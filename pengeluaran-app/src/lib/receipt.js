import { findCategory, isoOf } from './chatParser'
import { findDate, looksLikeNotif, parseNotif } from './notif'

// Rapikan foto: perkecil, abu-abu, dan tajamkan kontras supaya angka terbaca.
async function prepare(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(2.2, 1500 / Math.min(bmp.width, bmp.height), 2600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  const g = c.getContext('2d', { willReadFrequently: true })
  g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height)
  const im = g.getImageData(0, 0, c.width, c.height); const d = im.data
  const hist = new Uint32Array(256); let sum = 0
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; d[i] = v; hist[v] += 1; sum += v }
  const n = d.length / 4; const inv = sum / n < 105 // layar mode gelap dibalik
  let lo = 0; let hi = 255; let a = 0
  while (a < n * 0.02) a += hist[lo++]
  a = 0; while (a < n * 0.3) a += hist[hi--]
  if (inv) { lo = 0; hi = 255 }
  const span = Math.max(40, hi - lo)
  for (let i = 0; i < d.length; i += 4) { let v = Math.max(0, Math.min(255, ((d[i] - lo) * 255) / span)); if (inv) v = 255 - v; d[i] = d[i + 1] = d[i + 2] = v }
  g.putImageData(im, 0, 0)
  return c
}

// Pembacaan jalan di HP sendiri; foto tidak dikirim ke mana-mana.
export async function readImage(file, onProgress) {
  const [{ createWorker }, canvas] = await Promise.all([import('tesseract.js'), prepare(file)])
  const worker = await createWorker('ind', 1, { logger: (m) => { if (m.status === 'recognizing text') onProgress?.(0.3 + m.progress * 0.7); else onProgress?.(0.15) } })
  try {
    await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' })
    const { data } = await worker.recognize(canvas)
    return data.text
  } finally { await worker.terminate() }
}

const fix = (s) => s.replace(/(?<=[\d.,])[oO]|[oO](?=[\d.,]*\d)/g, '0').replace(/(?<=[\d.,])[lI|]/g, '1').replace(/(?<=[\d.,])[sS](?=\d)/g, '5')
function amounts(line) {
  const out = []
  for (const m of fix(line).matchAll(/\d{1,3}(?:[.,] ?\d{3})+(?:[.,]\d{2})?(?!\d)|\d{3,8}(?:[.,]\d{2})?(?![\d.,])/g)) {
    const v = Number(m[0].replace(/ /g, '').replace(/([.,])\d{2}$/, '').replace(/[.,]/g, ''))
    if (v >= 100 && v < 1e9) out.push(v)
  }
  return out
}

export function parseReceipt(text, ctx) {
  const { categories, subcategories = [], defaultPerson, defaultWalletId, now = new Date() } = ctx
  // tangkapan layar m-banking / notifikasi
  if (looksLikeNotif(text) && !/\b(sub ?total|kembali(an)?|kasir|qty)\b/i.test(text)) { const n = parseNotif(text, ctx); if (n) return n }
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 1)
  let total = 0; let score = -1; let fallback = 0
  lines.forEach((l, i) => {
    const t = l.toLowerCase().replace(/0/g, 'o')
    const nums = amounts(l)
    const isTime = /\d{1,2}[:.]\d{2}[:.]\d{2}|telp|npwp|\bno\b|jl\.|\d{2}[-/]\d{2}[-/]/.test(l.toLowerCase())
    const pay = /(tunai|cash|kembali|change|bayar$|bayar\s|debit|kartu|hemat|diskon|disc|ppn|pajak|dpp|item|qty|poin)/.test(t)
    if (!isTime && !pay) for (const v of nums) fallback = Math.max(fallback, v)
    let s = -1
    if (/grand\s*tot/.test(t)) s = 5
    else if (/(total|jumlah|tagihan)\s*(belanja|bayar|harga|akhir|pembayaran|tagihan)/.test(t)) s = 4
    else if (/\btota[l1i]\b/.test(t) && !/sub/.test(t) && !/(item|qty|diskon|hemat|disc|ppn)/.test(t)) s = 3
    else if (/(sub\s*tota)/.test(t)) s = 1
    if (s < 0) return
    const v = nums.at(-1) || (amounts(lines[i + 1] || '').length === 1 ? amounts(lines[i + 1])[0] : 0)
    if (v && s >= score) { score = s; total = v }
  })
  const amount = total || fallback
  if (!amount) return null
  const shop = lines.slice(0, 6).find((l) => (l.match(/[A-Za-z]/g) || []).length >= 4 && !/(jl\.?|jalan|telp|npwp|struk|receipt|nota|kasir|selamat|www|\d{4,})/i.test(l)) || ''
  const name = shop.replace(/[^A-Za-z0-9 .&'-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 32)
  let r = findCategory(` ${name.toLowerCase()} `, categories, 'expense')
  if (!r.sure) r = findCategory(` ${text.toLowerCase().replace(/\s+/g, ' ')} `, categories.filter((c) => !c.is_allocation && !['Cicilan', 'Tagihan'].includes(c.name)), 'expense')
  const sub = r.cat?.has_subcategory ? subcategories.find((s) => s.category_id === r.cat.id)?.id || null : null
  return {
    type: 'expense', amount, person: defaultPerson, date: findDate(text, now) || isoOf(now),
    category_id: r.cat?.id || '', subcategory_id: sub, sure: r.sure, wallet_id: defaultWalletId,
    note: name ? name.toLowerCase().replace(/\b\w/g, (x) => x.toUpperCase()) : 'Belanja (struk)',
    hint: score >= 3 ? '' : 'Baris TOTAL kurang jelas, cek lagi nominalnya ya.',
  }
}
