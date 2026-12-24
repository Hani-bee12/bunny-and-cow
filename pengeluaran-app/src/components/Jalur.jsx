import { useState } from 'react'
import Icon, { Head } from './Icon'
import Hero from './Hero'
import Sprite from '../world/Sprite'
import { PaySheet } from './Tagihan'
import { billStatus, cashTotal, walletBalances } from '../lib/money'
import { dayText, dueSoon } from '../lib/wealth'
import { formatRupiah, formatRupiahShort, MONTH_NAMES } from '../lib/format'

const ROW = 104
// Uang masuk dan keluar 30 hari ke depan sebagai stasiun di satu rel.
export default function Jalur({ data, onOpen, onNavigate }) {
  const [pay, setPay] = useState(null)
  const now = new Date(); const y = now.getFullYear(); const m = now.getMonth()
  const bal = cashTotal(data.wallets, walletBalances(data.wallets, data.transactions, data.transfers))
  const nx = new Date(y, m + 1, 1)
  const bills = [...billStatus(data.bills, data.transactions, y, m, now), ...billStatus(data.bills, data.transactions, nx.getFullYear(), nx.getMonth(), now)].filter((b) => !b.paid && b.inDays <= 30).map((b) => ({ key: `${b.id}${b.due.getMonth()}`, icon: b.icon, name: b.name, amount: Number(b.amount) * (b.type === 'income' ? 1 : -1), due: b.due, inDays: b.inDays, bill: b.due.getMonth() === m ? b : null }))
  const others = data.v4 ? dueSoon(data, now, 30).map((d) => { const debt = data.debts.find((x) => x.id === d.id); return { key: d.id, icon: d.icon, name: d.name, amount: d.amount * (debt?.kind === 'piutang' ? 1 : -1), due: d.due, inDays: d.inDays, page: debt ? debt.kind : 'cards' } }) : []
  let run = bal
  const list = [...bills, ...others].sort((a, b) => a.due - b.due || b.amount - a.amount).map((e) => ({ ...e, after: (run += e.amount) }))
  const low = list.find((e) => e.after < 0)
  const X = (i) => 40 + Math.round(Math.sin(i * 1.25) * 20)
  const pts = [-1, ...list.keys(), list.length].map((i) => [X(i), (i + 1) * ROW + 42])
  const path = pts.map(([x, py], i) => (i ? `C ${pts[i - 1][0]} ${pts[i - 1][1] + 46}, ${x} ${py - 46}, ${x} ${py}` : `M ${x} ${py}`)).join(' ')
  const todo = [
    ['Isi saldo awal rekening', !data.wallets.some((w) => Number(w.starting_balance)), () => onOpen('wallets')],
    ['Jadwalkan gaji', !data.bills.some((b) => b.type === 'income'), () => onOpen('income')],
    ['Jadwalkan tagihan', !data.bills.some((b) => b.type === 'expense'), () => onNavigate('plan', 'bills')],
    ['Tambah kartu kredit', data.v4 && !data.wallets.some((w) => w.kind === 'credit'), () => onOpen('cards')],
    ['Buat goal pertama', !data.goals.length, () => onNavigate('plan', 'goals')],
  ].filter((t) => t[1])
  const stop = (i, node) => <div className="stop" style={{ top: (i + 1) * ROW, left: X(i) - 24 }}>{node}</div>
  return (
    <div>
      <Hero id="month" label="Perkiraan 30 hari lagi" value={run} sub={low ? `Hati-hati, bisa minus sekitar ${low.due.getDate()} ${MONTH_NAMES[low.due.getMonth()]}` : list.length ? `${list.length} pemberhentian di depan` : 'Belum ada jadwal'} />
      <div className="track" style={{ height: (list.length + 2) * ROW }}>
        <svg width="90" height={(list.length + 2) * ROW} aria-hidden="true"><path d={path} className="ties" /><path d={path} className="rails" /><path d={path} className="bed" /></svg>
        {stop(-1, <><span className="stop-duo"><Sprite id="piggy" size={34} face={false} className="hop" /><Sprite id="cow" size={34} face={false} className="hop b" /></span><div><b>Hari ini</b><small>Uang di rekening {formatRupiah(bal)}</small></div></>)}
        {list.map((e, i) => (
          <button key={e.key} type="button" className={`stop ${e.inDays < 0 ? 'late' : ''}`} style={{ top: (i + 1) * ROW, left: X(i) - 24 }} onClick={() => (e.bill ? setPay(e.bill) : e.page ? onOpen(e.page) : onNavigate('plan', 'bills'))}>
            <span className={`stop-dot ${e.amount > 0 ? 'in' : ''}`}>{e.icon}</span>
            <div><b>{e.name}</b><small>{e.due.getDate()} {MONTH_NAMES[e.due.getMonth()].slice(0, 3)}, {dayText(e.inDays).toLowerCase()}</small><small className={e.after < 0 ? 'neg' : ''}>Sisa kira-kira {formatRupiahShort(e.after)}</small></div>
            <b className={`num ${e.amount > 0 ? 'pos' : ''}`}>{e.amount > 0 ? '+' : '-'}{formatRupiahShort(Math.abs(e.amount))}</b>
          </button>
        ))}
        {stop(list.length, <><span className="stop-dot end"><Icon name="goal" size={22} /></span><div><b>{list.length ? 'Sampai!' : 'Relnya masih kosong'}</b><small>{list.length ? `Perkiraan ${formatRupiah(run)}` : 'Tambah jadwal supaya stasiunnya muncul.'}</small></div></>)}
      </div>
      {todo.length > 0 && <><Head icon="form">Lengkapi rel</Head><div className="card">{todo.map(([t, , f]) => <button key={t} type="button" className="todo-row" onClick={f}><span>{t}</span><Icon name="right" size={18} /></button>)}</div></>}
      <p className="jar-note">Belanja harian yang belum terjadi tidak ikut dihitung.</p>
      {pay && <PaySheet bill={pay} data={data} onClose={() => setPay(null)} />}
    </div>
  )
}
