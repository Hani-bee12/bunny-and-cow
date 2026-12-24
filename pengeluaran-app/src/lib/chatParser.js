import { canBoth, isSolo } from '../config/people'
// Parser catatan keuangan bahasa Indonesia santai -> transaksi terstruktur.
// Contoh: "kopi 25rb gopay", "gaji 8jt", "cow bensin 50k kemarin", "nabung 500rb"

const INCOME_WORDS = ['gaji', 'thp', 'salary', 'thr', 'bonus', 'insentif', 'komisi', 'dividen', 'dapat', 'terima', 'diterima', 'dikasih', 'angpao', 'cashback', 'masuk', 'return', 'bunga', 'sppd', 'uang dinas']

// [nama kategori, tipe, kata kunci]
const CAT_RULES = [
  ['Tabungan', 'expense', ['nabung', 'tabung', 'tabungan', 'deposito']],
  ['Investasi', 'expense', ['investasi', 'saham', 'reksadana', 'emas', 'crypto', 'kripto', 'bibit', 'obligasi']],
  ['Cicilan', 'expense', ['cicilan', 'angsuran', 'kpr', 'paylater', 'kredit', 'kartu kredit']],
  ['Tagihan', 'expense', ['listrik', 'pln', 'token', 'pdam', 'wifi', 'internet', 'indihome', 'pulsa', 'paket data', 'bpjs', 'pajak', 'asuransi', 'tagihan', 'langganan', 'netflix', 'spotify']],
  ['Kesehatan', 'expense', ['dokter', 'obat', 'apotek', 'vitamin', 'klinik', 'rumah sakit', 'periksa', 'lab', 'sakit', 'k24', 'kimia farma', 'guardian', 'halodoc', 'rsud', 'rs']],
  ['Kecantikan', 'expense', ['skincare', 'salon', 'facial', 'makeup', 'make up', 'kosmetik', 'parfum', 'treatment', 'spa', 'lulur', 'rambut', 'creambath', 'nail', 'watsons', 'sociolla', 'sunscreen', 'lipstik']],
  ['Pendidikan', 'expense', ['kursus', 'spp', 'kuliah', 'sekolah', 'les ', 'seminar', 'training', 'buku', 'ukt', 'gramedia']],
  ['Transportasi', 'expense', ['bensin', 'pertamax', 'pertalite', 'solar', 'parkir', 'tol', 'gojek', 'grab', 'ojek', 'taksi', 'krl', 'busway', 'transjakarta', 'kereta', 'bbm', 'travel', 'spbu', 'pertamina', 'shell', 'maxim', 'gocar', 'goride', 'tiket', 'traveloka']],
  ['Hiburan', 'expense', ['nonton', 'bioskop', 'game', 'konser', 'liburan', 'wisata', 'karaoke', 'staycation', 'hotel', 'jalan-jalan', 'xxi', 'cgv', 'cinepolis', 'timezone']],
  ['Sosial', 'expense', ['sedekah', 'donasi', 'zakat', 'kondangan', 'amplop', 'arisan', 'sumbangan', 'kado', 'traktir', 'infaq']],
  ['Makan di Luar', 'expense', ['makan', 'resto', 'restoran', 'cafe', 'kafe', 'kopi', 'jajan', 'bakso', 'nasi', 'ayam', 'mie', 'gofood', 'grabfood', 'shopeefood', 'sarapan', 'lunch', 'dinner', 'boba', 'minum', 'warung', 'seblak', 'sate', 'pizza', 'burger', 'snack', 'dessert', 'kfc', 'mcd', 'mcdonalds', 'starbucks', 'solaria', 'hokben', 'janji jiwa', 'kopi kenangan', 'mixue', 'richeese', 'rm', 'depot', 'bakery', 'roti']],
  ['Kebutuhan Pokok', 'expense', ['belanja bulanan', 'sembako', 'beras', 'sayur', 'galon', 'gas ', 'minyak', 'telur', 'groceries', 'supermarket', 'indomaret', 'alfamart', 'pasar', 'popok', 'susu', 'sabun', 'deterjen', 'tisu', 'daging', 'buah', 'hypermart', 'superindo', 'transmart', 'alfamidi', 'swalayan', 'eramart', 'minimarket', 'giant', 'lotte']],
  ['Belanja', 'expense', ['beli', 'shopee', 'tokopedia', 'lazada', 'baju', 'sepatu', 'tas ', 'olshop', 'belanja', 'tiktok shop', 'celana', 'jaket', 'tas', 'lampu', 'perabot', 'sprei', 'ace', 'informa', 'ikea', 'oli', 'ban', 'aki', 'servis', 'service', 'bengkel', 'sparepart', 'uniqlo', 'matahari', 'miniso']],
  // pemasukan
  ['THP', 'income', ['gaji', 'thp', 'salary']],
  ['Perjalanan Dinas', 'income', ['dinas', 'sppd']],
  ['Insentif', 'income', ['insentif', 'bonus', 'komisi']],
  ['THR', 'income', ['thr']],
  ['Return Investasi', 'income', ['dividen', 'return', 'bunga', 'profit', 'cuan']],
  ['Hadiah', 'income', ['hadiah', 'dikasih', 'angpao', 'kado']],
]

const SUB_RULES = [
  ['Rumah', ['rumah', 'perabot', 'furnitur', 'ikea', 'dekor', 'panci', 'kasur', 'lemari', 'sofa', 'kipas', 'lampu']],
  ['Kendaraan', ['sparepart', 'aki', 'ban ', 'oli', 'servis', 'service', 'bengkel', 'motor', 'mobil', 'helm']],
]

const WALLET_ALIASES = [
  ['wallet', ['gopay', 'ovo', 'dana', 'shopeepay', 'linkaja', 'e-wallet', 'ewallet', 'jenius', 'sakuku']],
  ['bank', ['bca', 'bri', 'bni', 'mandiri', 'transfer', 'tf', 'debit', 'atm', 'm-banking', 'mbanking', 'qris', 'cimb', 'permata', 'bsi']],
  ['cash', ['cash', 'tunai', 'kontan']],
]

const norm = (s) => ` ${s.toLowerCase().replace(/\s+/g, ' ')} `
const cache = new Map()
// Cocok per kata utuh, supaya "tol" tidak kena "botol" dan "emas" tidak kena "kemasan".
const hasWord = (text, kw) => {
  let re = cache.get(kw)
  if (!re) { re = new RegExp(`(^|[^a-z0-9])${kw.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(nya)?(?![a-z0-9])`); cache.set(kw, re) }
  return re.test(text)
}

// Belajar dari koreksi: kata pertama catatan -> kategori pilihan (tersimpan di HP ini).
const LEARN = 'bc_learn'
const readLearn = () => { try { return JSON.parse(localStorage.getItem(LEARN) || '{}') } catch { return {} } }
const keyOf = (note) => (note || '').toLowerCase().match(/[a-z]{3,}/g)?.filter((w) => !['beli', 'bayar', 'buat', 'untuk'].includes(w))[0]
export function learn(note, categoryId) {
  const k = keyOf(note); if (!k) return
  try { localStorage.setItem(LEARN, JSON.stringify({ ...readLearn(), [k]: categoryId })) } catch { /* abaikan */ }
}

function pad(n) { return String(n).padStart(2, '0') }
export function isoOf(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }

function parseDate(text, now) {
  const d = new Date(now)
  let rest = text
  if (/kemarin lusa|lusa kemarin|2 hari (yang )?lalu/.test(text)) { d.setDate(d.getDate() - 2); rest = rest.replace(/kemarin lusa|lusa kemarin|2 hari (yang )?lalu/, '') }
  else if (/\bkemarin\b|1 hari (yang )?lalu/.test(text)) { d.setDate(d.getDate() - 1); rest = rest.replace(/\bkemarin\b|1 hari (yang )?lalu/, '') }
  else if (/\b(tgl|tanggal)\s*(\d{1,2})\b/.test(text)) {
    const m = text.match(/\b(tgl|tanggal)\s*(\d{1,2})\b/)
    const day = Math.min(Number(m[2]), 31)
    d.setDate(day)
    if (d > now) d.setMonth(d.getMonth() - 1)
    rest = rest.replace(m[0], '')
  } else rest = rest.replace(/\b(hari ini|tadi pagi|tadi siang|tadi malam|tadi|barusan)\b/, '')
  return { date: isoOf(d), rest }
}

// Ambil nominal. Mengembalikan { amount, rest } atau null.
function parseAmount(text) {
  const re = /(\d+(?:[.,]\d+)*)\s*(rb|ribu|k|jt|juta|m\b|miliar)?/g
  let best = null
  let m
  while ((m = re.exec(text))) {
    const raw = m[1]
    const suf = m[2]
    let val
    if (suf) {
      const mult = /^(rb|ribu|k)$/.test(suf) ? 1e3 : /^(jt|juta)$/.test(suf) ? 1e6 : 1e9
      // "1,5jt" / "1.5jt" -> desimal; "1.500rb" -> ribuan
      const dec = /^\d+[.,]\d{1,2}$/.test(raw) ? parseFloat(raw.replace(',', '.')) : parseFloat(raw.replace(/[.,]/g, ''))
      val = dec * mult
    } else {
      val = parseFloat(raw.replace(/[.,]/g, ''))
      if (val < 500) continue // bukan nominal (mis. "2 gelas")
    }
    if (!best || (suf && !best.suf) || (!!suf === !!best.suf && val > best.val)) best = { val, suf, str: m[0] }
  }
  if (!best) return null
  return { amount: Math.round(best.val), rest: text.replace(best.str, ' ') }
}

export function findCategory(text, categories, type) {
  const list = categories.filter((c) => c.type === type)
  const byName = (name) => list.find((c) => c.name.toLowerCase() === name.toLowerCase())
  for (const [k, id] of Object.entries(readLearn())) if (hasWord(text, k)) { const c = list.find((x) => x.id === id); if (c) return { cat: c, sure: true } }
  for (const [name, t, kws] of CAT_RULES) {
    if (t !== type) continue
    if (kws.some((k) => hasWord(text, k))) { const c = byName(name); if (c) return { cat: c, sure: true } }
  }
  // cocokkan nama kategori buatan sendiri
  const own = list.find((c) => c.name.length > 2 && hasWord(text, c.name.toLowerCase()))
  if (own) return { cat: own, sure: true }
  const fallback = byName('Lainnya')
  return { cat: fallback, sure: false }
}

export function findWallet(text, wallets, fallbackId) {
  for (const w of wallets) {
    if (w.name.length > 1 && hasWord(text, w.name.toLowerCase())) return w.id
  }
  for (const [kind, kws] of WALLET_ALIASES) {
    if (kws.some((k) => hasWord(text, k)) && !(kind === 'wallet' && /dana (darurat|pensiun|pendidikan|masuk|keluar)/.test(text))) {
      const w = wallets.find((x) => {
        const n = x.name.toLowerCase()
        return kind === 'wallet' ? /wallet|pay|dana|ovo/.test(n) : kind === 'bank' ? /bank|bca|bri|mandiri|bni/.test(n) : /cash|tunai/.test(n)
      })
      if (w) return w.id
    }
  }
  return fallbackId || wallets[0]?.id || ''
}

function titleCase(s) {
  const t = s.replace(/\s+/g, ' ').replace(/^[\s,.\-–]+|[\s,.\-–]+$/g, '')
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''
}

function splitChunks(text) {
  const pieces = text.split(/\n|;|,(?=\s*[a-zA-Z])|\bdan\b|\blalu\b|\bterus\b|\bsama\b(?=.*\d)/i).map((s) => s.trim()).filter(Boolean)
  const chunks = []
  for (const p of pieces) {
    const hasNum = /\d/.test(p)
    if (!hasNum && chunks.length) chunks[chunks.length - 1] += ` ${p}`
    else chunks.push(p)
  }
  return chunks
}

// Deteksi pertanyaan (bukan pencatatan)
export function detectQuery(text) {
  const t = text.toLowerCase().trim()
  if (/^(saldo|rekening|dompet)\b|\bsaldo\b.*\?*$/.test(t) && !/\d{3,}/.test(t)) return { kind: 'balance' }
  if (/^(sisa|budget|jatah)\b.*|\bsisa budget\b/.test(t) && !/\d{4,}/.test(t)) return { kind: 'budget', text: t }
  if (/^(rekap|ringkasan|total|status|laporan|summary)\b|bulan ini\s*\??$/.test(t) && !/\d{4,}/.test(t)) return { kind: 'summary' }
  if (/^(streak|nyatet)\b/.test(t)) return { kind: 'streak' }
  return null
}

export function parseMessage(text, ctx) {
  const { categories, subcategories = [], wallets, defaultPerson, defaultWalletId, now = new Date() } = ctx
  const chunks = splitChunks(text)
  const items = []
  for (const chunk of chunks) {
    let low = norm(chunk)
    const dt = parseDate(low, now)
    low = dt.rest
    const am = parseAmount(low)
    if (!am) continue
    low = am.rest

    let person = defaultPerson
    if (/\bbunny\b|\bbuny\b|\bistri\b|\bbunbun\b/.test(low)) person = 'piggy'
    else if (/\bcow\b|\bsuami\b|\bsapi\b/.test(low)) person = 'cow'
    if (isSolo()) person = defaultPerson
    if (canBoth() && (/\bberdua\b|\bbarengan\b|\bpatungan\b/.test(low) || (/\bbunn?y\b/.test(low) && /\bcow\b/.test(low)))) person = 'both'

    const isIncome = INCOME_WORDS.some((w) => hasWord(low, w)) && !/\b(beli|bayar|bayarin)\b/.test(low)
    const type = isIncome ? 'income' : 'expense'
    const { cat, sure } = findCategory(low, categories, type)
    let subcategoryId = null
    if (cat?.has_subcategory) {
      const subs = subcategories.filter((s) => s.category_id === cat.id)
      let pick = null
      for (const [name, kws] of SUB_RULES) if (kws.some((k) => hasWord(low, k))) pick = subs.find((s) => s.name.toLowerCase() === name.toLowerCase())
      subcategoryId = (pick || subs.find((s) => /self/i.test(s.name)) || subs[0])?.id || null
    }
    const walletId = findWallet(low, wallets, defaultWalletId)
    const note = titleCase(
      chunk
        .replace(/\b(rb|ribu|k|jt|juta)\b/gi, (x) => x)
        .replace(/(\d+(?:[.,]\d+)*)\s*(rb|ribu|k|jt|juta)?/gi, '')
        .replace(/\b(bunny|buny|cow|kemarin lusa|kemarin|tadi|hari ini|barusan|pakai|pake|via|pakek|tgl|tanggal)\b/gi, '')
        .replace(/\b(gopay|ovo|dana|shopeepay|linkaja|bca|bri|bni|mandiri|cash|tunai|transfer|tf|debit)\b/gi, '')
        .replace(/\b\d+\b/g, '')
    )
    items.push({
      type, person, amount: am.amount, date: dt.date,
      category_id: cat?.id || '', subcategory_id: subcategoryId, wallet_id: walletId,
      note: note || cat?.name || '', sure,
    })
  }
  return items
}
