import { jarOf, spendByCategory } from './budget'
import { billStatus, isAlloc, monthTotals } from './money'
import { isSolo, splitBoth } from '../config/people'
import { isoOf } from './chatParser'

const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const weekStart = (now) => add(now, -((now.getDay() + 6) % 7))
const logDay = (t) => isoOf(new Date(t.created_at || t.date))

// Tiga misi per minggu, digilir. Semuanya dihitung dari catatan asli.
export function weekMissions(data, now = new Date()) {
  const a = weekStart(now); const from = isoOf(a); const today = isoOf(now); const to = isoOf(add(a, 6))
  const catMap = Object.fromEntries(data.categories.map((c) => [c.id, c]))
  const tx = data.transactions.filter((t) => t.date >= from && t.date <= to)
  const logged = data.transactions.filter((t) => { const d = logDay(t); return d >= from && d <= today })
  const passed = []; for (let d = a; isoOf(d) < today; d = add(d, 1)) passed.push(isoOf(d))
  const jajan = new Set(tx.filter((t) => t.type === 'expense' && jarOf(catMap[t.category_id]) === 'want').map((t) => t.date))
  const months = [...new Set([from, to])].map((d) => d.slice(0, 7))
  const bills = [...new Set(months)].flatMap((k) => { const [y, m] = k.split('-').map(Number); return billStatus(data.bills, data.transactions, y, m - 1, now) }).filter((b) => isoOf(b.due) >= from && isoOf(b.due) <= to && b.type === 'expense')
  const M = {
    rajin: { icon: 'pencil', title: 'Nyatet 5 hari', desc: 'Tidak harus berurutan', have: new Set(logged.map(logDay)).size, goal: 5 },
    sepuluh: { icon: 'receipt', title: 'Catat 10 transaksi', desc: 'Parkir dan jajan kecil ikut dihitung', have: logged.length, goal: 10 },
    puasa: { icon: 'heart', title: '2 hari tanpa jajan', desc: 'Hari yang sudah lewat, tanpa belanja Keinginan', have: logged.length ? passed.filter((d) => !jajan.has(d)).length : 0, goal: 2 },
    duo: { icon: 'users', title: 'Kompak berdua', desc: 'Bunny dan Cow sama-sama punya catatan', have: new Set(splitBoth(tx).map((t) => t.person)).size, goal: 2 },
    nabung: { icon: 'leaf', title: 'Sisihkan sekali', desc: 'Catat tabungan atau investasi, berapa pun', have: tx.filter((t) => t.type === 'expense' && isAlloc(catMap, t)).length, goal: 1 },
    tagihan: { icon: 'repeat', title: 'Beresin tagihan minggu ini', desc: bills.map((b) => b.name).join(', '), have: bills.filter((b) => b.paid).length, goal: bills.length },
  }
  const w = Math.floor((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) / 864e5 + 3) / 7)
  const ids = [['rajin', 'sepuluh'][w % 2], ['puasa', isSolo() ? 'puasa' : 'duo'][w % 2], bills.length && w % 2 === 0 ? 'tagihan' : 'nabung']
  return { key: from, left: 7 - ((now.getDay() + 6) % 7), list: ids.map((id) => ({ id, ...M[id], done: M[id].have >= M[id].goal })) }
}

export function badges(data, streak, now = new Date()) {
  const { transactions: tx, categories, goals } = data
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]))
  const days = [...new Set(tx.map(logDay))].sort()
  let best = streak; let run = 0; let prev = null
  for (const d of days) { run = prev && isoOf(add(new Date(`${prev}T00:00`), 1)) === d ? run + 1 : 1; best = Math.max(best, run); prev = d }
  const months = [...new Set(tx.map((t) => t.date.slice(0, 7)))].filter((k) => k < isoOf(now).slice(0, 7))
  let plus = 0; let saver = 0; let rem = 0
  for (const k of months) {
    const [y, m] = k.split('-').map(Number); const t = monthTotals(tx, catMap, y, m - 1)
    if (!t.income) continue
    if (t.net >= 0) plus += 1
    if (t.alloc / t.income >= 0.2) saver += 1
    const sp = spendByCategory(tx, y, m - 1); const lim = categories.filter((c) => Number(c.budget_amount) > 0 && !c.is_allocation)
    if (lim.length && lim.every((c) => (sp[c.id] || 0) <= Number(c.budget_amount))) rem += 1
  }
  const goal = Math.max(0, ...goals.map((g) => Number(g.current_amount) / Number(g.target_amount)))
  return [
    { id: 'c10', icon: 'pencil', name: 'Pena Baru', desc: '10 transaksi', have: tx.length, goal: 10 },
    { id: 'c100', icon: 'receipt', name: 'Buku Tebal', desc: '100 transaksi', have: tx.length, goal: 100 },
    { id: 'c1000', icon: 'crown', name: 'Raja Struk', desc: '1.000 transaksi', have: tx.length, goal: 1000 },
    { id: 's7', icon: 'fire', name: 'Api Kecil', desc: '7 hari beruntun', have: best, goal: 7 },
    { id: 's30', icon: 'fire', name: 'Api Unggun', desc: '30 hari beruntun', have: best, goal: 30 },
    { id: 's100', icon: 'star', name: 'Bintang Jatuh', desc: '100 hari beruntun', have: best, goal: 100 },
    { id: 'plus', icon: 'coins', name: 'Bulan Hijau', desc: 'Sebulan tidak minus', have: plus, goal: 1 },
    { id: 'saver', icon: 'leaf', name: 'Celengan Baja', desc: 'Nabung 20% sebulan', have: saver, goal: 1 },
    { id: 'rem', icon: 'shield', name: 'Rem Pakem', desc: 'Sebulan sesuai budget', have: rem, goal: 1 },
    { id: 'goal', icon: 'trophy', name: 'Sampai Tujuan', desc: 'Satu goal tercapai', have: Math.floor(goal * 100), goal: 100, unit: '%' },
  ].map((b) => ({ ...b, done: b.have >= b.goal }))
}
