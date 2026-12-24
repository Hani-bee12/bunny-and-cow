// Helper hitung budget: periode bulan, kantong 50/30/20, riwayat 6 bulan.

export const JARS = [
  { id: 'need', label: 'Kebutuhan', icon: '🏠', pct: 50, color: 'var(--alloc)', soft: 'var(--alloc-soft)' },
  { id: 'want', label: 'Keinginan', icon: '🎈', pct: 30, color: 'var(--expense)', soft: 'var(--expense-soft)' },
  { id: 'save', label: 'Tabungan', icon: '🐖', pct: 20, color: 'var(--income)', soft: 'var(--income-soft)' },
]

const NEED_NAMES = ['kebutuhan pokok', 'transportasi', 'kesehatan', 'cicilan', 'tagihan', 'pendidikan']

// Kategori -> kantong. Alokasi = Tabungan, lalu pilihan sendiri (kolom jar), daftar kebutuhan dasar = Kebutuhan, sisanya Keinginan.
export function jarOf(cat) {
  if (!cat) return 'want'
  if (cat.is_allocation) return 'save'
  if (cat.jar) return cat.jar
  return NEED_NAMES.includes((cat.name || '').trim().toLowerCase()) ? 'need' : 'want'
}

// Info posisi hari dalam bulan yang dilihat.
export function monthClock(year, month, today = new Date()) {
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cur = year * 12 + month
  const nowIdx = today.getFullYear() * 12 + today.getMonth()
  let day
  if (cur < nowIdx) day = daysInMonth
  else if (cur > nowIdx) day = 0
  else day = today.getDate()
  const daysLeft = cur < nowIdx ? 0 : cur > nowIdx ? daysInMonth : daysInMonth - day + 1 // termasuk hari ini
  return { daysInMonth, day, daysLeft, progress: day / daysInMonth, isCurrent: cur === nowIdx }
}

export function inMonth(t, year, month) {
  const d = new Date(t.date)
  return d.getFullYear() === year && d.getMonth() === month
}

// Total pengeluaran per kategori pada satu bulan.
export function spendByCategory(transactions, year, month) {
  const m = {}
  for (const t of transactions) {
    if (t.type !== 'expense' || !inMonth(t, year, month)) continue
    m[t.category_id] = (m[t.category_id] || 0) + Number(t.amount)
  }
  return m
}

// Riwayat n bulan terakhir (termasuk bulan terpilih) untuk satu kategori.
export function categoryHistory(transactions, categoryId, year, month, n = 6) {
  const out = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(year, month - i, 1)
    let sum = 0
    for (const t of transactions) {
      if (t.type !== 'expense' || t.category_id !== categoryId) continue
      if (inMonth(t, d.getFullYear(), d.getMonth())) sum += Number(t.amount)
    }
    out.push({ year: d.getFullYear(), month: d.getMonth(), value: sum })
  }
  return out
}

export function monthIncome(transactions, year, month) {
  let s = 0
  for (const t of transactions) if (t.type === 'income' && inMonth(t, year, month)) s += Number(t.amount)
  return s
}

// 'safe' | 'near' | 'over' berdasar rasio pemakaian vs limit
export function budgetState(spent, limit) {
  if (!limit) return 'none'
  const r = spent / limit
  if (r >= 1) return 'over'
  if (r >= 0.8) return 'near'
  return 'safe'
}

export const STATE_LABEL = { safe: 'Aman', near: 'Hampir habis', over: 'Lewat budget', none: 'Tanpa budget' }
export const STATE_COLOR = { safe: 'var(--income)', near: 'var(--warn)', over: 'var(--expense)', none: 'var(--ink3)' }
