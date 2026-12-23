import { findCategory, findWallet, isoOf } from './chatParser'

const num = (raw) => {
  let s = raw.replace(/[.,]+$/, '')
  // buang sen: 150.000,00 atau 150,000.00
  s = s.replace(/([.,])(\d{2})$/, (m, sep, d, i, all) => (/[.,]/.test(all.slice(0, i)) || all.slice(0, i).length > 3 ? '' : m))
  return Number(s.replace(/[.,]/g, ''))
}
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'me[iy]', 'jun', 'jul', 'a(?:gu|ug)', 'sep', 'o[ck]t', 'nov', 'de[cs]']

export function findDate(text, now = new Date()) {
  const t = text.toLowerCase()
  let d
  let m = t.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/)
  if (m) d = new Date(+m[1], m[2] - 1, +m[3])
  if (!d && (m = t.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/))) d = new Date(+m[3] < 100 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1])
  if (!d) for (let i = 0; i < 12 && !d; i++) { m = t.match(new RegExp(`\\b(\\d{1,2})[ -]?${MONTHS[i]}[a-z]*[ -]?(\\d{4}|\\d{2})?\\b`)); if (m) d = new Date(m[2] ? (+m[2] < 100 ? 2000 + +m[2] : +m[2]) : now.getFullYear(), i, +m[1]) }
  const age = d ? (now - d) / 864e5 : null
  return d && !Number.isNaN(+d) && age > -1 && age < 400 ? isoOf(d) : null
}

// OTP dan promo tidak pernah dijadikan transaksi.
export const isNoise = (t) => /\b(otp|kode verifikasi|kode rahasia|jangan berikan|password)\b/i.test(t) || (/\b(promo|diskon|voucher|hingga|s\.?d\.?|nikmati|klaim)\b/i.test(t) && !/\b(berhasil|sukses|terima|diterima|debit|kredit|pembayaran sebesar)\b/i.test(t))
export const looksLikeNotif = (t) => /\b(rp|idr)\.?\s*\d/i.test(t) && /(berhasil|sukses|dana (masuk|keluar)|transfer|pembayaran|debit|kredit|transaksi|qris|rekening|saldo|diterima|masuk ke|keluar dari|top ?up)/i.test(t) && t.length > 28

export function parseNotif(raw, { categories, wallets, defaultPerson, defaultWalletId, now = new Date() }) {
  if (!raw || isNoise(raw)) return null
  const text = raw.replace(/\s+/g, ' ').trim()
  const low = ` ${text.toLowerCase()} `
  // nominal pertama yang bukan saldo, biaya, atau limit
  let amount = 0
  const re = /(?:rp|idr)\.?\s*(\d[\d.,]*)/gi
  let m
  while ((m = re.exec(text))) {
    const before = text.slice(Math.max(0, m.index - 22), m.index).toLowerCase()
    if (/(saldo|sisa|biaya|admin|limit|fee)[^a-z]*(\w+ ?)?(:|adalah|sebesar)?\s*$/.test(before)) continue
    const v = num(m[1]); if (v >= 100) { amount = v; break }
  }
  if (!amount) return null
  const topup = /top ?up|isi saldo/.test(low)
  const inn = /(dana masuk|uang masuk|transfer masuk|menerima|diterima|telah masuk|masuk ke|kredit(?!.*kartu)|\bcr\b|transfer dari|dikirim(kan)? oleh|kiriman|gaji|refund|cashback)/.test(low)
  const out = /(pembayaran|bayar|pembelian|debit|\bdb\b|transfer ke|transfer kepada|keluar|tarik tunai|qris|belanja|penarikan)/.test(low)
  const type = inn && !(out && !/(transfer dari|menerima|dana masuk|uang masuk|transfer masuk)/.test(low)) ? 'income' : 'expense'
  const who = text.match(type === 'income'
    ? /\b(?:dari|oleh|from)\s+([A-Za-z0-9][\w .&'*-]{1,32}?)(?=\s+(?:sebesar|sejumlah|senilai|pada|tgl|tanggal|ke|rp|idr|berhasil|via|melalui|dengan|sudah|telah|\d)|[.,;:!]|$)/i
    : /\b(?:ke|kepada|di|merchant|to|at|untuk)\s+([A-Za-z0-9][\w .&'*-]{1,32}?)(?=\s+(?:sebesar|sejumlah|senilai|pada|tgl|tanggal|dari|rp|idr|berhasil|via|melalui|dengan|sudah|telah|\d)|[.,;:!]|$)/i)
  let name = who?.[1]?.trim() || ''
  if (/^(rekening|rek|akun|saldo|kartu|no)\b/i.test(name)) name = name.replace(/^\S+\s*/, '')
  name = name.replace(/\b\d{5,}\b/g, '').trim()
  const { cat, sure } = findCategory(` ${name.toLowerCase()} ${type === 'income' ? low : ''} `, categories, type)
  return {
    type, amount, person: defaultPerson, date: findDate(text, now) || isoOf(now),
    category_id: sure || cat ? cat?.id || '' : '', subcategory_id: null, sure: !!cat && sure,
    wallet_id: findWallet(low, wallets, defaultWalletId),
    note: name ? name.replace(/\b\w+/g, (w) => (w === w.toUpperCase() && w.length > 3 ? w[0] + w.slice(1).toLowerCase() : w)) : topup ? 'Top up' : /tarik tunai/.test(low) ? 'Tarik tunai' : type === 'income' ? 'Dana masuk' : 'Pembayaran',
    hint: topup || /tarik tunai|penarikan/.test(low) ? 'Ini pindah uang antar rekening sendiri? Pakai Transfer saja supaya tidak terhitung belanja.' : '',
  }
}
