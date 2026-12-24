import { JARS, jarOf } from './budget'
import { box } from './net'

export const DEFAULT = { need: 50, want: 30, save: 20 }
export const planOf = (data) => ({ ...DEFAULT, ...(data.settings?.find((s) => s.key === 'budget')?.value || box.get('bc_rencana', {})) })
export const jarsOf = (plan) => JARS.map((j) => ({ ...j, pct: plan[j.id] }))
export const RECIPES = [
  { id: 'seimbang', name: 'Kaki tiga', need: 50, want: 30, desc: 'Paling umum, gampang diikuti' },
  { id: 'nabung', name: 'Mode celengan', need: 45, want: 15, desc: 'Ngebut buat DP atau goal' },
  { id: 'rumah', name: 'Rumah dulu', need: 65, want: 20, desc: 'Cicilan dan dapur lagi besar' },
  { id: 'santai', name: 'Nikmati hidup', need: 50, want: 40, desc: 'Boleh, asal tetap ada sisa' },
]

// Rata-rata per bulan dari bulan-bulan yang ada catatannya, paling banyak 3 terakhir (bulan ini tidak ikut).
export function habits(data, now = new Date()) {
  const cur = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const months = [...new Set(data.transactions.map((t) => t.date.slice(0, 7)))].filter((m) => m < cur).sort().slice(-3)
  const n = months.length || 1; const cat = {}; let income = 0; let thisMonth = 0
  for (const t of data.transactions) {
    const m = t.date.slice(0, 7); const v = Number(t.amount)
    if (t.type === 'income') { if (m === cur) thisMonth += v; if (months.includes(m)) income += v / n } else if (months.includes(m)) cat[t.category_id] = (cat[t.category_id] || 0) + v / n
  }
  return { cat, income, thisMonth, months: months.length }
}

// Bagi jatah satu kantong ke kategorinya. Angka yang sudah dikunci tidak berubah.
export function share(total, cats, { habit, fixed, locked }) {
  const out = {}; let left = total
  for (const c of cats) if (locked[c.id] !== undefined) { out[c.id] = locked[c.id]; left -= locked[c.id] }
  const free = cats.filter((c) => locked[c.id] === undefined)
  if (!free.length) return out
  left = Math.max(0, left)
  const w = free.map((c) => Math.max(habit[c.id] || 0, fixed[c.id] || 0, total * 0.04)); const sum = w.reduce((a, b) => a + b, 0)
  free.forEach((c, i) => { out[c.id] = Math.floor((left * w[i]) / sum / 5000) * 5000 })
  const big = free.reduce((b, c) => (out[c.id] > out[b.id] ? c : b), free[0])
  out[big.id] += left - free.reduce((s, c) => s + out[c.id], 0)
  return out
}
export const guessJar = (c) => jarOf(c)
