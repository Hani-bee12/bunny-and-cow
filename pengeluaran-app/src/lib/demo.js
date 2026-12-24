import { isoOf } from './chatParser'

// Data contoh di memori untuk versi coba. Tidak menyentuh Supabase.
export function makeDemo() {
  const now = new Date()
  const ago = (n) => { const d = new Date(now); d.setDate(d.getDate() - n); return isoOf(d) }
  const day = (n, back = 0) => { const d = new Date(now.getFullYear(), now.getMonth() - back, n); return isoOf(d > now ? now : d) }
  const C = (id, name, type, icon, color, x = {}) => ({ id, name, type, icon, color, is_allocation: false, has_subcategory: false, budget_amount: null, sort_order: Number(id.slice(1)), ...x })
  const e = 'expense'; const i = 'income'
  const categories = [
    C('e1', 'Kebutuhan Pokok', e, '🏠', '#4CAF7D', { budget_amount: 4000000 }), C('e2', 'Makan di Luar', e, '🍽️', '#FF9F45', { budget_amount: 1800000 }), C('e3', 'Transportasi', e, '🚗', '#4FA8E0', { budget_amount: 900000 }), C('e4', 'Belanja', e, '🛍️', '#F45B9E', { budget_amount: 1200000, has_subcategory: true }), C('e5', 'Hiburan', e, '🎉', '#9B7EDE', { budget_amount: 500000 }), C('e6', 'Kesehatan', e, '💊', '#FF7A9C'), C('e7', 'Kecantikan', e, '💄', '#E754C2'), C('e8', 'Pendidikan', e, '🎓', '#F5C445'), C('e9', 'Cicilan', e, '📄', '#7C8DB5'), C('e10', 'Tagihan', e, '🧾', '#6E7FA3', { budget_amount: 1500000 }), C('e11', 'Sosial', e, '🤝', '#FF8B6A'), C('e12', 'Tabungan', e, '🌱', '#2FBF9F', { is_allocation: true }), C('e13', 'Investasi', e, '📈', '#1FA98A', { is_allocation: true }), C('e14', 'Lainnya', e, '✨', '#B0AEC7'),
    C('i1', 'THP', i, '💼', '#34B87A'), C('i2', 'Perjalanan Dinas', i, '✈️', '#4FA8E0'), C('i3', 'Insentif', i, '⭐', '#FFB648'), C('i4', 'THR', i, '🎁', '#FF6F91'), C('i5', 'Return Investasi', i, '📈', '#2FBF9F'), C('i6', 'Hadiah', i, '🎀', '#C67EF0'), C('i7', 'Lainnya', i, '✨', '#B0AEC7'),
  ]
  let n = 0
  const T = (type, person, amount, cat, date, w, note, x = {}) => ({ id: `t${++n}`, type, person, amount, date, category_id: cat, subcategory_id: cat === 'e4' ? 's1' : null, wallet_id: w, note, bill_id: null, debt_id: null, created_at: `${date}T10:00:00`, ...x })
  const transactions = [
    T(e, 'both', 86000, 'e2', ago(0), 'w', 'Ayam geprek berdua'), T(e, 'cow', 640000, 'e4', ago(2), 'k', 'Helm baru'), T(e, 'piggy', 850000, 'e9', day(5), 'b', 'Cicilan kulkas', { debt_id: 'd1' }), T(e, 'piggy', 850000, 'e9', day(5, 1), 'b', 'Cicilan kulkas', { debt_id: 'd1' }), T(e, 'cow', 50000, 'e3', ago(1), 'c', 'Bensin'), T(e, 'piggy', 420000, 'e1', ago(2), 'b', 'Belanja mingguan'), T(e, 'cow', 310000, 'e5', ago(3), 'w', 'Nonton dan karaoke'), T(e, 'cow', 265000, 'e2', ago(4), 'w', 'Makan malam'), T(e, 'piggy', 390000, 'e4', ago(5), 'w', 'Sandal'), T(e, 'piggy', 185000, 'e7', ago(6), 'w', 'Skincare'),
    T(i, 'piggy', 8500000, 'i1', day(1), 'b', 'Gaji'), T(i, 'cow', 9500000, 'i1', day(1), 'b', 'Gaji'), T(i, 'cow', 750000, 'i3', day(15), 'b', 'Insentif'), T(e, 'piggy', 1500000, 'e12', day(2), 'b', 'Nabung'), T(e, 'cow', 1000000, 'e13', day(3), 'b', 'Reksadana'), T(e, 'piggy', 1650000, 'e1', day(11), 'b', 'Sembako bulanan'), T(e, 'cow', 380000, 'e3', day(12), 'b', 'Servis dan tol'), T(e, 'cow', 375000, 'e10', day(10), 'b', 'Wifi', { bill_id: 'b2' }), T(e, 'piggy', 540000, 'e2', day(8), 'b', 'Makan keluarga'), T(e, 'cow', 245000, 'e5', day(14), 'w', 'Game'),
  ]
  for (let k = 1; k <= 11; k++) transactions.push(T(i, 'piggy', 6500000, 'i1', day(1, k), 'b', 'Gaji'), T(i, 'cow', 7500000, 'i1', day(1, k), 'b', 'Gaji'), T(e, 'piggy', 2400000 + ((k * 7) % 5) * 260000, 'e1', day(9, k), 'b', 'Sembako'), T(e, 'cow', 800000 + ((k * 5) % 7) * 130000, 'e2', day(13, k), 'b', 'Makan'), T(e, 'cow', 250000 + ((k * 3) % 4) * 160000, 'e5', day(19, k), 'b', 'Hiburan'), T(e, 'piggy', 350000 + ((k * 11) % 6) * 120000, 'e4', day(21, k), 'b', 'Belanja'), T(e, 'piggy', 2000000, 'e12', day(3, k), 'b', 'Nabung'))
  const db = {
    wallets: [{ id: 'c', name: 'Cash', icon: '💵', color: '#4F8A6B', starting_balance: 650000 }, { id: 'b', name: 'Bank', icon: '🏦', color: '#5F7FB0', starting_balance: 4200000 }, { id: 'w', name: 'E-Wallet', icon: '📱', color: '#B98A4A', starting_balance: 2500000 }, { id: 'k', name: 'Kartu Kredit', icon: '💳', color: '#665AB0', starting_balance: -1150000, kind: 'credit', credit_limit: 8000000, due_day: Math.min(28, now.getDate() + 5) }],
    settings: [],
    assets: [{ id: 'a1', name: 'Antam', kind: 'emas', qty: 15, buy_price: 1450000, price: 1820000, price_at: ago(4), person: 'both' }, { id: 'a2', name: 'Reksadana pasar uang', kind: 'reksadana', qty: 9200, buy_price: 1510, price: 1622, price_at: ago(36), person: 'cow' }, { id: 'a3', name: 'Motor', kind: 'kendaraan', qty: 1, buy_price: 24000000, price: 16500000, price_at: ago(20), person: 'both' }],
    debts: [{ id: 'd1', kind: 'utang', name: 'Cicilan kulkas', principal: 5100000, due_date: null, person: 'both', created_at: day(4, 2) }, { id: 'd2', kind: 'piutang', name: 'Rina', principal: 1500000, due_date: ago(-6), person: 'piggy', created_at: day(4, 1) }],
    categories, subcategories: [{ id: 's1', category_id: 'e4', name: 'Self Fulfillment', sort_order: 1 }, { id: 's2', category_id: 'e4', name: 'Rumah', sort_order: 2 }, { id: 's3', category_id: 'e4', name: 'Kendaraan', sort_order: 3 }],
    transactions, starting_balances: [{ id: 'x', category_id: 'e12', amount: 5000000 }],
    goals: [{ id: 'g1', name: 'Liburan ke Jepang', icon: '✈️', color: '#B34A76', target_amount: 30000000, target_date: `${now.getFullYear() + 1}-10-01`, starting_amount: 0, current_amount: 17500000, items: [{ id: 'k1', name: 'Paspor berdua', amount: 1300000, date: ago(12), done: true }, { id: 'k2', name: 'Tiket pesawat', amount: 13000000, date: ago(-40), done: false }, { id: 'k3', name: 'Visa', amount: 1000000, date: ago(-95), done: false }, { id: 'k4', name: 'Hotel 6 malam', amount: 7500000, date: ago(-120), done: false }] }, { id: 'g2', name: 'DP rumah', icon: '🏠', color: '#665AB0', target_amount: 90000000, target_date: `${now.getFullYear() + 3}-06-01`, starting_amount: 0, current_amount: 21000000, items: [] }],
    bills: [{ id: 'b1', name: 'Listrik', icon: '💡', type: e, amount: 450000, due_day: Math.min(28, now.getDate() + 2), category_id: 'e10', wallet_id: 'b', person: 'cow', active: true }, { id: 'b2', name: 'Wifi', icon: '📶', type: e, amount: 375000, due_day: 10, category_id: 'e10', wallet_id: 'b', person: 'cow', active: true }, { id: 'b3', name: 'Air PDAM', icon: '💧', type: e, amount: 120000, due_day: 28, category_id: 'e10', wallet_id: 'b', person: 'piggy', active: true }],
    transfers: [{ id: 'f1', from_wallet_id: 'b', to_wallet_id: 'c', amount: 500000, date: ago(3), person: 'cow' }, { id: 'f2', from_wallet_id: 'b', to_wallet_id: null, amount: 1500000, date: day(4, 1), person: 'piggy', debt_id: 'd2' }, { id: 'f3', from_wallet_id: null, to_wallet_id: 'b', amount: 500000, date: ago(6), person: 'piggy', debt_id: 'd2' }],
    inbox: [{ id: 'n1', raw: 'BCA: Pembayaran QRIS berhasil ke INDOMARET SEMPAJA sebesar Rp 87.500,00.', created_at: now.toISOString() }, { id: 'n2', raw: 'Livin: transaksi debit Rp 45.000 di KOPI KENANGAN berhasil', created_at: now.toISOString() }],
  }
  const by = { transactions: ['date', -1], transfers: ['date', -1], categories: ['sort_order', 1] }
  let k = 0
  const from = (t) => {
    let op = ['select']; let id
    const run = () => {
      const [kind, v] = op
      if (kind === 'insert') [].concat(v).forEach((x) => db[t].unshift({ id: `z${++k}`, created_at: new Date().toISOString(), ...x }))
      if (kind === 'update') db[t] = db[t].map((x) => (x.id === id ? { ...x, ...v } : x))
      if (kind === 'delete') db[t] = db[t].filter((x) => x.id !== id)
      if (kind === 'upsert' && !Array.isArray(v)) { const o = db[t].find((x) => (t === 'settings' ? x.key === v.key : x.category_id === v.category_id)); if (o) Object.assign(o, v); else db[t].push({ id: `z${++k}`, ...v }) }
      const [key, dir] = by[t] || []
      return { data: key ? [...db[t]].sort((a, b) => (a[key] < b[key] ? -dir : a[key] > b[key] ? dir : 0)) : [...db[t]], error: null }
    }
    const q = { select: () => q, order: () => q, range: () => q, eq: (_c, v) => { id = v; return q }, insert: (v) => { op = ['insert', v]; return q }, update: (v) => { op = ['update', v]; return q }, upsert: (v) => { op = ['upsert', v]; return q }, delete: () => { op = ['delete']; return q }, then: (ok, no) => Promise.resolve().then(run).then(ok, no) }
    return q
  }
  return { from }
}
