import { isoOf } from './chatParser'

// Hitung streak hari berturut-turut ada pencatatan (berdasar tanggal transaksi dibuat/di-input).
// Pakai created_at (hari input) supaya input mundur tidak merusak streak.
export function computeStreak(transactions, now = new Date()) {
  const days = new Set()
  for (const t of transactions) {
    const src = t.created_at || t.date
    if (!src) continue
    days.add(isoOf(new Date(src)))
  }
  const cur = new Date(now)
  let streak = 0
  if (!days.has(isoOf(cur))) cur.setDate(cur.getDate() - 1) // belum nyatet hari ini: streak masih hidup sampai kemarin
  while (days.has(isoOf(cur))) { streak += 1; cur.setDate(cur.getDate() - 1) }
  return { streak, loggedToday: days.has(isoOf(now)) }
}
