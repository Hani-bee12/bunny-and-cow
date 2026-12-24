import { inYM, isAlloc } from './money'
import { isoOf } from './chatParser'
import { MONTH_NAMES } from './format'
import { isSolo, PEOPLE, splitBoth } from '../config/people'

const sumOf = (l) => l.reduce((s, t) => s + Number(t.amount), 0)

// Semua angka yang dipakai stan Pasar Malam, untuk satu bulan atau satu tahun.
export function wrappedStats({ transactions, categories }, { mode, year, month }, now = new Date()) {
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]))
  const inside = (t, y, m) => (mode === 'month' ? inYM(t.date, y, m) : new Date(t.date).getFullYear() === y)
  const tx = transactions.filter((t) => inside(t, year, month))
  const spendOf = (l) => l.filter((t) => t.type === 'expense' && !isAlloc(catMap, t))
  const spend = spendOf(tx)
  const expense = sumOf(spend)
  const income = sumOf(tx.filter((t) => t.type === 'income'))
  const alloc = sumOf(tx.filter((t) => t.type === 'expense' && isAlloc(catMap, t)))
  const [py, pm] = mode === 'month' ? (month === 0 ? [year - 1, 11] : [year, month - 1]) : [year - 1, 0]
  const before = sumOf(spendOf(transactions.filter((t) => inside(t, py, pm))))

  const by = {}
  for (const t of spend) { const c = catMap[t.category_id]; const k = c?.id || 'x'; by[k] ||= { id: k, name: c?.name || 'Tanpa kategori', icon: c?.icon || '✨', value: 0, count: 0 }; by[k].value += Number(t.amount); by[k].count += 1 }
  const cats = Object.values(by).sort((a, b) => b.value - a.value)

  const cur = mode === 'month' ? now.getFullYear() === year && now.getMonth() === month : now.getFullYear() === year
  const n = mode === 'month' ? (cur ? now.getDate() : new Date(year, month + 1, 0).getDate()) : cur ? now.getMonth() + 1 : 12
  const series = Array.from({ length: n }, (_, i) => ({ label: mode === 'month' ? `${i + 1} ${MONTH_NAMES[month]}` : MONTH_NAMES[i], value: 0, top: null }))
  for (const t of spend) { const d = new Date(t.date); const s = series[mode === 'month' ? d.getDate() - 1 : d.getMonth()]; if (!s) continue; s.value += Number(t.amount); if (!s.top || Number(t.amount) > Number(s.top.amount)) s.top = t }
  const peak = series.reduce((b, s, i) => (s.value > series[b].value ? i : b), 0)

  const people = PEOPLE.map((p) => ({ ...p, value: sumOf(splitBoth(spend).filter((t) => t.person === p.id)) }))
  const big = spend.reduce((b, t) => (!b || Number(t.amount) > Number(b.amount) ? t : b), null)
  const days = new Set(transactions.filter((t) => t.created_at && inside({ date: isoOf(new Date(t.created_at)) }, year, month)).map((t) => isoOf(new Date(t.created_at)))).size
  const saveRate = income ? (alloc / income) * 100 : 0
  const net = income - expense - alloc
  const top = cats[0]?.name
  let persona = income && net < 0 ? ['Duo Nekat Tapi Kompak', 'Keluar lebih banyak dari yang masuk, tapi tetap berdua.']
    : saveRate >= 20 ? ['Duo Celengan Baja', 'Nabung dulu, baru jajan. Panutan.']
      : { 'Makan di Luar': ['Tim Perut Bahagia', 'Bahagia itu sederhana: makan enak berdua.'], Belanja: ['Duo Keranjang Penuh', 'Kurir paket sudah hafal alamat kalian.'], Hiburan: ['Tim Akhir Pekan', 'Kerja serius, healing lebih serius.'], 'Kebutuhan Pokok': ['Duo Dapur Ngebul', 'Rumah aman, perut kenyang, prioritas jelas.'], Transportasi: ['Tim Jalan Terus', 'Di mana ada jalan, di situ ada kalian.'] }[top] || ['Duo Paling Rapi', 'Semua tercatat, tidak ada yang kabur.']
  if (isSolo()) persona = [persona[0].replace('Duo', 'Si').replace('Tapi Kompak', 'Tapi Jujur'), persona[1].replace(', tapi tetap berdua', ', tapi semuanya tercatat').replace('makan enak berdua', 'makan enak').replace('alamat kalian', 'alamatmu').replace('di situ ada kalian', 'di situ ada kamu')]
  return { mode, year, month, label: mode === 'month' ? `${MONTH_NAMES[month]} ${year}` : `Tahun ${year}`, count: tx.length, income, expense, alloc, net, before, beforeLabel: mode === 'month' ? MONTH_NAMES[pm] : `${py}`, cats, series, peak, people, big: big && { ...big, cat: catMap[big.category_id] }, days, saveRate, persona }
}
