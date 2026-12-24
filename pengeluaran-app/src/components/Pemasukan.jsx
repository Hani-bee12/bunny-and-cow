import { useState } from 'react'
import Icon, { Head } from './Icon'
import Hero from './Hero'
import { BillForm } from './Tagihan'
import { formatRupiah, formatRupiahShort, MONTH_NAMES } from '../lib/format'

export default function Pemasukan({ data }) {
  const [form, setForm] = useState(null)
  const now = new Date(); const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1))
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  const inc = data.transactions.filter((t) => t.type === 'income' && t.date.slice(0, 7) >= key(months[0]) && t.date.slice(0, 7) <= key(now))
  const per = months.map((d) => inc.filter((t) => t.date.slice(0, 7) === key(d)).reduce((s, t) => s + Number(t.amount), 0))
  const filled = per.filter(Boolean).length; const sum = per.reduce((a, b) => a + b, 0); const max = Math.max(1, ...per)
  const src = Object.values(inc.reduce((m, t) => { const c = data.categories.find((x) => x.id === t.category_id); const k = c?.id || 'x'; m[k] ||= { id: k, name: c?.name || 'Tanpa kategori', icon: c?.icon || '✨', v: 0 }; m[k].v += Number(t.amount); return m }, {})).sort((a, b) => b.v - a.v)
  const routine = data.bills.filter((b) => b.type === 'income' && b.active !== false)
  return (
    <div>
      <Hero id="income" label="Rata-rata masuk per bulan" value={filled ? Math.round(sum / filled) : 0} sub={filled ? `Dari ${filled} bulan yang ada catatannya` : 'Belum ada pemasukan 6 bulan ini'} />
      {sum > 0 && <div className="card"><div className="h6">{months.map((d, i) => <div key={i} className="h6-col"><div className="h6-val">{per[i] ? formatRupiahShort(per[i]) : '-'}</div><div className="h6-bar-wrap"><div className={`h6-bar ${i === 5 ? 'cur' : ''}`} style={{ height: `${Math.max(2, (per[i] / max) * 100)}%` }} /></div><div>{MONTH_NAMES[d.getMonth()].slice(0, 3)}</div></div>)}</div></div>}
      {src.length > 0 && <><Head icon="coins">Sumbernya</Head><div className="card">{src.map((s) => <div key={s.id} className="cat-row"><span className="cat-icon">{s.icon}</span><span className="cat-mid"><span className="cat-line"><b>{s.name}</b><b className="num">{formatRupiahShort(s.v)}</b></span><span className="bar"><i style={{ width: `${(s.v / sum) * 100}%`, background: 'var(--income)' }} /></span></span></div>)}</div></>}
      <Head icon="repeat" side={<button className="btn btn-small" onClick={() => setForm({})}><Icon name="plus" size={18} />Rutin</button>}>Datang tiap bulan</Head>
      {routine.length === 0 && <div className="card empty-state"><p>Jadwalkan gaji sekali saja. Tanggalnya muncul di rel Bulan ini.</p></div>}
      <div className="wallet-list">{routine.map((b) => <button key={b.id} className="wallet-card" style={{ '--c': 'var(--income)' }} onClick={() => setForm(b)}><span className="wallet-ico">{b.icon}</span><span><b>{b.name}</b><small>Tiap tanggal {b.due_day}</small></span><b className="num">{formatRupiah(b.amount)}</b></button>)}</div>
      {form && <BillForm bill={form.id ? form : null} type="income" data={data} onClose={() => setForm(null)} />}
    </div>
  )
}
