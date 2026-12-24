import { walletBalances, isCredit, cashTotal } from './money'

export const ASSET_KINDS = [
  { id: 'emas', icon: '🥇', name: 'Emas', unit: 'gram', invest: true },
  { id: 'reksadana', icon: '📊', name: 'Reksadana', unit: 'unit', invest: true },
  { id: 'saham', icon: '📈', name: 'Saham', unit: 'lembar', invest: true },
  { id: 'kripto', icon: '🪙', name: 'Kripto', unit: 'koin', invest: true },
  { id: 'deposito', icon: '🏦', name: 'Deposito', unit: '', invest: true },
  { id: 'kendaraan', icon: '🛵', name: 'Kendaraan', unit: '' },
  { id: 'properti', icon: '🏡', name: 'Rumah, tanah', unit: '' },
  { id: 'lainnya', icon: '📦', name: 'Lainnya', unit: '' },
]
export const kindOf = (a) => ASSET_KINDS.find((k) => k.id === a.kind) || ASSET_KINDS.at(-1)
export const assetValue = (a) => Number(a.qty) * Number(a.price)
export const assetCost = (a) => Number(a.qty) * Number(a.buy_price)

// Gerakan uang satu utang/piutang. Cicilan bisa berupa belanja (transaksi) atau pindah uang.
export function debtState(d, transactions, transfers) {
  const mine = transfers.filter((t) => t.debt_id === d.id)
  const out = mine.filter((t) => t.from_wallet_id && !t.to_wallet_id)
  const into = mine.filter((t) => t.to_wallet_id && !t.from_wallet_id)
  const utang = d.kind === 'utang'
  const pays = [...transactions.filter((t) => t.debt_id === d.id), ...(utang ? out : into)]
  const paid = pays.reduce((s, t) => s + Number(t.amount), 0)
  // Pinjaman yang uangnya pernah masuk rekening tidak dihitung belanja lagi saat dicicil.
  return { ...d, paid, left: Math.max(0, Number(d.principal) - paid), asSpend: utang && into.length === 0, pays: pays.sort((a, b) => (a.date < b.date ? 1 : -1)) }
}
export const debtList = (data) => data.debts.map((d) => debtState(d, data.transactions, data.transfers))

const days = (d, now) => Math.round((d - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5)
export const dayText = (n) => (n < 0 ? `Lewat ${-n} hari` : n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : `${n} hari lagi`)

export function cardState(w, bal, now = new Date()) {
  const owe = Math.max(0, -(bal[w.id] || 0)); const limit = Number(w.credit_limit) || 0
  let due = null
  if (w.due_day) {
    const at = (m) => new Date(now.getFullYear(), m, Math.min(w.due_day, new Date(now.getFullYear(), m + 1, 0).getDate()))
    due = at(now.getMonth()); if (days(due, now) < 0) due = at(now.getMonth() + 1)
  }
  return { ...w, owe, limit, used: limit ? owe / limit : 0, due, inDays: due ? days(due, now) : null }
}

// Kartu dan utang yang jatuh temponya dekat, untuk Beranda.
export function dueSoon(data, now = new Date(), within = 7) {
  const bal = walletBalances(data.wallets, data.transactions, data.transfers)
  const cards = data.wallets.filter(isCredit).map((w) => cardState(w, bal, now)).filter((c) => c.owe > 0 && c.due && c.inDays <= within).map((c) => ({ id: c.id, icon: c.icon, name: `Bayar ${c.name}`, amount: c.owe, due: c.due, inDays: c.inDays }))
  const debts = debtList(data).filter((d) => d.left > 0 && d.due_date).map((d) => { const due = new Date(`${d.due_date}T00:00`); return { id: d.id, icon: d.kind === 'utang' ? '🤲' : '🫴', name: d.kind === 'utang' ? `Utang ${d.name}` : `Tagih ${d.name}`, amount: d.left, due, inDays: days(due, now) } }).filter((d) => d.inDays <= within)
  return [...cards, ...debts].sort((a, b) => a.due - b.due)
}

// Total kekayaan. skip = baris yang sengaja tidak dihitung.
export function wealth(data, skip) {
  const bal = walletBalances(data.wallets, data.transactions, data.transfers)
  const invest = data.assets.filter((a) => kindOf(a).invest)
  const rows = [{ id: 'cash', icon: '👛', name: 'Rekening dan tunai', value: cashTotal(data.wallets, bal) }]
  for (const c of data.categories.filter((x) => x.is_allocation)) {
    const v = data.transactions.reduce((s, t) => s + (t.category_id === c.id && t.type === 'expense' ? Number(t.amount) : 0), Number(data.startingBalances.find((s) => s.category_id === c.id)?.amount) || 0)
    if (v) rows.push({ id: `c${c.id}`, icon: c.icon, name: c.name, value: v, dup: invest.length > 0 && /invest/i.test(c.name) })
  }
  for (const k of ASSET_KINDS) { const l = data.assets.filter((a) => kindOf(a).id === k.id); if (l.length) rows.push({ id: `a${k.id}`, icon: k.icon, name: k.name, value: l.reduce((s, a) => s + assetValue(a), 0) }) }
  const debts = debtList(data)
  const sum = (kind) => debts.filter((d) => d.kind === kind).reduce((s, d) => s + d.left, 0)
  if (sum('piutang')) rows.push({ id: 'piutang', icon: '🫴', name: 'Dipinjam orang', value: sum('piutang') })
  const owe = data.wallets.filter(isCredit).reduce((s, w) => s + cardState(w, bal).owe, 0)
  if (owe) rows.push({ id: 'kartu', icon: '💳', name: 'Kartu kredit', value: -owe })
  if (sum('utang')) rows.push({ id: 'utang', icon: '🤲', name: 'Utang', value: -sum('utang') })
  // Investasi yang sudah dicatat harganya tidak dihitung dua kali, kecuali dinyalakan sendiri.
  const all = rows.map((r) => ({ ...r, on: skip[r.id] === undefined ? !r.dup : !skip[r.id] }))
  const on = all.filter((r) => r.on)
  return { rows: all, have: on.filter((r) => r.value > 0).reduce((s, r) => s + r.value, 0), owe: -on.filter((r) => r.value < 0).reduce((s, r) => s + r.value, 0), total: on.reduce((s, r) => s + r.value, 0) }
}
