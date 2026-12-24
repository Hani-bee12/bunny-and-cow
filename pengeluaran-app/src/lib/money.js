import { monthClock, spendByCategory } from './budget'
import { isoOf } from './chatParser'
import { ofPerson } from '../config/people'

export const isAlloc = (catMap, t) => !!catMap[t.category_id]?.is_allocation
export const inYM = (iso, y, m) => { const d = new Date(iso); return d.getFullYear() === y && d.getMonth() === m }

// Saldo per rekening = saldo awal + masuk - keluar +/- transfer.
// Saldo awal milik bersama, jadi hanya dihitung waktu melihat "Semua".
export function walletBalances(wallets, transactions, transfers = [], person = 'all') {
  const bal = Object.fromEntries(wallets.map((w) => [w.id, person === 'all' ? Number(w.starting_balance) || 0 : 0]))
  for (const t of ofPerson(transactions, person)) {
    if (!(t.wallet_id in bal)) continue
    bal[t.wallet_id] += (t.type === 'income' ? 1 : -1) * Number(t.amount)
  }
  for (const t of transfers) {
    if (person !== 'all' && t.person !== person) continue
    if (t.from_wallet_id in bal) bal[t.from_wallet_id] -= Number(t.amount)
    if (t.to_wallet_id in bal) bal[t.to_wallet_id] += Number(t.amount)
  }
  return bal
}

// Uang yang benar-benar ada: kartu kredit tidak ikut, karena saldonya utang.
export const isCredit = (w) => w.kind === 'credit'
export const cashTotal = (wallets, bal) => wallets.reduce((s, w) => s + (isCredit(w) ? 0 : bal[w.id] || 0), 0)

export function monthTotals(transactions, catMap, y, m, person = 'all') {
  const r = { income: 0, expense: 0, alloc: 0 }
  for (const t of ofPerson(transactions, person)) {
    if (!inYM(t.date, y, m)) continue
    if (t.type === 'income') r.income += Number(t.amount)
    else if (isAlloc(catMap, t)) r.alloc += Number(t.amount)
    else r.expense += Number(t.amount)
  }
  return { ...r, net: r.income - r.expense - r.alloc }
}

// Status tagihan bulan ini. Lunas = ada transaksi bulan itu yang terhubung ke tagihan.
export function billStatus(bills, transactions, y, m, now = new Date()) {
  const dim = new Date(y, m + 1, 0).getDate()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return bills.filter((b) => b.active !== false).map((b) => {
    const due = new Date(y, m, Math.min(b.due_day, dim))
    const paid = transactions.find((t) => t.bill_id === b.id && inYM(t.date, y, m))
    return { ...b, due, paid, inDays: Math.round((due - today) / 864e5) }
  }).sort((a, b) => a.due - b.due)
}

// Jatah aman hari ini: uang bulan ini yang belum terpakai dan belum dipesan tagihan,
// dibagi sisa hari, lalu dikurangi belanja hari ini.
export function safeToday({ transactions, categories, bills, now = new Date() }) {
  const y = now.getFullYear(); const m = now.getMonth()
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]))
  const tot = monthTotals(transactions, catMap, y, m)
  const clock = monthClock(y, m, now)
  const todayISO = isoOf(now)
  const spentToday = transactions.reduce((s, t) => s + (t.type === 'expense' && t.date === todayISO && !t.bill_id && !isAlloc(catMap, t) ? Number(t.amount) : 0), 0)
  const unpaid = billStatus(bills, transactions, y, m, now).filter((b) => !b.paid && b.type !== 'income').reduce((s, b) => s + Number(b.amount), 0)
  let pool; let basis
  if (tot.income > 0) { pool = tot.net - unpaid; basis = 'income' } else {
    const spend = spendByCategory(transactions, y, m)
    const lim = categories.filter((c) => c.type === 'expense' && !c.is_allocation && Number(c.budget_amount) > 0)
    if (!lim.length) return { basis: null, daysLeft: clock.daysLeft, spentToday }
    pool = lim.reduce((s, c) => s + Number(c.budget_amount) - (spend[c.id] || 0), 0); basis = 'budget'
  }
  const quota = Math.max(0, (pool + spentToday) / clock.daysLeft)
  return { basis, pool, unpaid, quota, spentToday, left: quota - spentToday, daysLeft: clock.daysLeft }
}

// Cuaca dunia pixel = kondisi budget bulan ini.
export function budgetWeather(transactions, categories, now = new Date()) {
  const y = now.getFullYear(); const m = now.getMonth()
  const spend = spendByCategory(transactions, y, m)
  const cats = categories.filter((c) => c.type === 'expense' && !c.is_allocation && Number(c.budget_amount) > 0)
  const limit = cats.reduce((s, c) => s + Number(c.budget_amount), 0)
  const spent = cats.reduce((s, c) => s + (spend[c.id] || 0), 0)
  const over = cats.filter((c) => (spend[c.id] || 0) >= Number(c.budget_amount))
  const { progress } = monthClock(y, m, now)
  if (!limit) return { sky: 'cerah', over, text: 'Cuaca ikut budget. Atur budget di Rencana, ya.' }
  if (spent >= limit) return { sky: 'hujan', over, text: 'Hujan: total budget bulan ini sudah lewat.' }
  if (over.length || spent / limit > progress + 0.08) return { sky: 'berawan', over, text: over.length ? `Berawan: ${over[0].name} lewat budget.` : 'Berawan: belanja lebih cepat dari kalender.' }
  return { sky: 'cerah', over, text: 'Cerah: budget masih aman.' }
}

// Kemungkinan dobel: nominal dan jenis sama, tanggal beda paling jauh sehari.
export function findTwin(item, transactions) {
  return transactions.find((t) => t.type === item.type && Number(t.amount) === Number(item.amount) && Math.abs(new Date(t.date) - new Date(item.date)) <= 864e5)
}

export function toCSV({ transactions, categories, subcategories, wallets, people }) {
  const by = (l) => Object.fromEntries(l.map((x) => [x.id, x.name]))
  const c = by(categories); const s = by(subcategories); const w = by(wallets); const p = by(people)
  const q = (v) => { let x = String(v ?? ''); if (/^[=+\-@]/.test(x)) x = `'${x}`; return `"${x.replaceAll('"', '""')}"` }
  const rows = [['Tanggal', 'Jenis', 'Nominal', 'Kategori', 'Subkategori', 'Rekening', 'Siapa', 'Catatan'].join(';')]
  for (const t of transactions) rows.push([t.date, t.type === 'income' ? 'Pemasukan' : 'Pengeluaran', Number(t.amount), q(c[t.category_id]), q(s[t.subcategory_id]), q(w[t.wallet_id]), q(p[t.person]), q(t.note)].join(';'))
  return `\uFEFF${rows.join('\r\n')}`
}
