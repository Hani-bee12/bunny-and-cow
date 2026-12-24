import { findCategory, isoOf } from './chatParser'
import { findTwin } from './money'

const MON = ['jan', 'feb', 'mar', 'apr', 'mei|may', 'jun', 'jul', 'agu|aug|ags', 'sep', 'okt|oct', 'nov', 'des|dec'].map((x) => new RegExp(`^(${x})`, 'i'))

export function readCSV(text) {
  const t = text.replace(/^\uFEFF/, '')
  const head = t.split(/\r?\n/).slice(0, 40).join('\n')
  const sep = [';', '\t', ',', '|'].map((s) => [s, head.split(s).length]).sort((a, b) => b[1] - a[1])[0][0]
  const rows = []; let row = []; let c = ''; let q = false
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++ } else q = false } else c += ch } else if (ch === '"' && c.trim() === '') { q = true; c = '' } else if (ch === sep) { row.push(c.trim()); c = '' } else if (ch === '\n') { row.push(c.trim()); rows.push(row); row = []; c = '' } else if (ch !== '\r') c += ch
  }
  if (c || row.length) { row.push(c.trim()); rows.push(row) }
  return rows.filter((r) => r.some(Boolean))
}

export function parseNum(s) {
  let x = String(s ?? '').trim()
  if (!/\d/.test(x) || /[a-z]{4,}/i.test(x) || /\d[/:]\d/.test(x)) return null
  const neg = /^\(|^-|-$|^rp\.?\s*-/i.test(x)
  x = x.replace(/^\s*(rp|idr)\.?/i, '').replace(/[^\d.,]/g, '')
  const dec = x.match(/[.,](\d{1,2})$/)
  const whole = (dec ? x.slice(0, -dec[0].length) : x).replace(/[.,]/g, '')
  const v = Number(`${whole || 0}.${dec ? dec[1] : 0}`)
  return Number.isFinite(v) ? (neg ? -v : v) : null
}

export function parseDate(s, now = new Date(), year = null) {
  const x = String(s ?? '').replace(/^'/, '').trim()
  let m = x.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  let y; let mo; let d
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]]
  else if ((m = x.match(/^(\d{1,2})[-/. ](\d{1,2})(?:[-/. ](\d{4}|\d{2}))?(?!\d)/))) [d, mo, y] = [+m[1], +m[2], m[3] ? +m[3] : null]
  else if ((m = x.match(/^(\d{1,2})[-/. ]?([a-z]{3,9})[-/. ]?(\d{4}|\d{2})?/i))) { mo = MON.findIndex((r) => r.test(m[2])) + 1; d = +m[1]; y = m[3] ? +m[3] : null }
  if (!mo || mo > 12 || !d || d > 31) return null
  if (y !== null && y < 100) y += 2000
  if (y === null) { y = year || now.getFullYear(); if (!year && new Date(y, mo - 1, d) > now) y -= 1 }
  const out = new Date(y, mo - 1, d)
  return out.getMonth() === mo - 1 && y > 1999 ? isoOf(out) : null
}

const H = { date: /tanggal|tgl|date/i, desc: /keterangan|deskripsi|description|uraian|rincian|remark|detail|narasi|berita|transaksi$/i, out: /debet|debit|keluar|pengeluaran|withdraw/i, in: /kredit|credit|masuk|pemasukan|deposit/i, amount: /jumlah|nominal|amount|mutasi|nilai/i }

export function guessColumns(rows) {
  let at = -1; let col = { date: -1, desc: -1, amount: -1, out: -1, in: -1 }
  for (let i = 0; i < Math.min(rows.length, 40); i++) {
    const f = (re, skip = []) => rows[i].findIndex((c, j) => !skip.includes(j) && c.length < 45 && re.test(c) && !/saldo|balance/i.test(c))
    const date = f(H.date)
    if (date < 0 || rows[i].length < 3 || parseNum(rows[i].at(-1))) continue
    const o = f(H.out, [date]); const n = f(H.in, [date])
    const pair = o >= 0 && n >= 0 && o !== n
    const amount = pair ? -1 : f(H.amount, [date])
    if (!pair && amount < 0) continue
    at = i; col = { date, desc: f(H.desc, [date, o, n, amount]), amount, out: pair ? o : -1, in: pair ? n : -1 }; break
  }
  if (at < 0) { // tanpa judul kolom: tebak dari isinya
    const r = rows.find((x) => x.some((c) => parseDate(c)) && x.some((c) => parseNum(c)))
    if (r) { const date = r.findIndex((c) => parseDate(c)); const amount = r.findIndex((c, j) => j !== date && parseNum(c)); col = { ...col, date, amount } }
  }
  if (col.desc < 0) { // kolom dengan teks terpanjang
    const len = []; rows.slice(at + 1, at + 30).forEach((r) => r.forEach((c, j) => { if (j !== col.date && j !== col.amount) len[j] = (len[j] || 0) + (c.match(/[a-z]/gi) || []).length }))
    col.desc = len.reduce((b, v, j) => ((v || 0) > (len[b] || 0) ? j : b), 0)
  }
  return { at, col, width: Math.max(...rows.slice(0, 200).map((r) => r.length)), names: at >= 0 ? rows[at] : [] }
}

const clean = (s) => s.replace(/\b(TRSF|TRANSFER|E-?BANKING|DB|CR|DEBIT|KARTU|QRIS?|QR|BI-?FAST|KE|DARI|PEMBAYARAN|TRANSAKSI|PENDING|WS\w*|FTS\w*|FTFVA)\b|\d{4,}[\w/]*|\d+[/:]\d+|[-_/*:|]{1,}/gi, ' ').replace(/\s+/g, ' ').trim()

export function toDrafts(rows, { at, col }, { categories, subcategories, transactions, wallet, person, now = new Date() }) {
  const per = rows.slice(0, Math.max(at, 0)).flat().join(' ').match(/\d{1,2}[-/]\d{1,2}[-/](\d{4})/)
  const out = []
  rows.slice(at + 1).forEach((r, i) => {
    const date = parseDate(r[col.date], now, per ? +per[1] : null)
    if (!date) return
    let v; let type
    if (col.amount >= 0) {
      const raw = r[col.amount] || ''; v = parseNum(raw)
      const mark = (raw.match(/\b(DB|CR|DR|D|K|C)\b/i) || r.map((c) => c.match(/^(DB|CR|DR|D|K|C|debet|debit|kredit|credit)$/i)).find(Boolean) || [])[0]
      type = mark ? (/^(cr|k|c|kredit|credit)$/i.test(mark) ? 'income' : 'expense') : v < 0 ? 'expense' : /\b(CR|gaji|masuk|bunga|terima)\b/i.test(r[col.desc]) ? 'income' : 'expense'
    } else {
      const o = Math.abs(parseNum(r[col.out]) || 0); const n = Math.abs(parseNum(r[col.in]) || 0)
      v = o || n; type = o ? 'expense' : 'income'
    }
    v = Math.round(Math.abs(v || 0))
    if (!v) return
    const raw = (r[col.desc] || '').replace(/\s+/g, ' ')
    const cash = /tarikan|tarik tunai|\bATM\b|cash withdrawal|setoran tunai|top ?up/i.test(raw)
    const g = findCategory(` ${raw.toLowerCase()} `, categories, type)
    const it = { type, amount: v, date, note: (clean(raw) || raw).slice(0, 60), raw, person, wallet_id: wallet, sure: g.sure, category_id: g.cat?.id || '', subcategory_id: g.cat?.has_subcategory ? subcategories.find((s) => s.category_id === g.cat.id)?.id || null : null }
    const twin = findTwin(it, transactions)
    out.push({ ...it, key: i, twin, cash, on: !twin && !cash })
  })
  return out
}
