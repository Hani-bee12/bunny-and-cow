import { ask } from '../lib/ask'
import { useState } from 'react'
import Sheet, { NeedSQL } from './Sheet'
import Icon, { Head } from './Icon'
import { isSolo, whoDefault, whoOptions } from '../config/people'
import { billStatus } from '../lib/money'
import { isoOf } from '../lib/chatParser'
import { formatRupiah, formatRupiahShort, MONTH_NAMES } from '../lib/format'
import { celebrate } from '../lib/sound'

const ICONS = ['🧾', '💡', '📶', '💧', '🏠', '🚗', '🏍️', '📱', '🎓', '🏥', '💳', '💼']
export const dueText = (b) => (b.paid ? 'Sudah dicatat' : b.inDays < 0 ? `Lewat ${-b.inDays} hari` : b.inDays === 0 ? 'Hari ini' : b.inDays === 1 ? 'Besok' : `${b.inDays} hari lagi`)

export function BillRow({ b, onPay, onEdit }) {
  const urgent = !b.paid && b.inDays <= 3
  return (
    <div className={`bill-row ${b.paid ? 'paid' : urgent ? 'urgent' : ''}`}>
      <div className="bill-date"><b>{b.due.getDate()}</b><small>{MONTH_NAMES[b.due.getMonth()].slice(0, 3)}</small></div>
      <button type="button" className="bill-info" onClick={() => onEdit?.(b)} disabled={!onEdit}>
        <b>{b.icon} {b.name}</b><small>{formatRupiah(b.paid ? b.paid.amount : b.amount)} · {dueText(b)}</small>
      </button>
      {b.paid ? <span className="bill-ok"><Icon name="check" size={20} /></span> : <button type="button" className="btn btn-small" onClick={() => onPay(b)}>{b.type === 'income' ? 'Terima' : 'Bayar'}</button>}
    </div>
  )
}

export function PaySheet({ bill, data, onClose }) {
  const [amount, setAmount] = useState(String(bill.amount))
  const [date, setDate] = useState(isoOf(new Date()))
  const [wallet, setWallet] = useState(bill.wallet_id || data.wallets[0]?.id || '')
  const [person, setPerson] = useState(bill.person || 'piggy')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const pay = async () => {
    setBusy(true)
    try {
      await data.addTransaction({ type: bill.type, person, amount: Number(amount), date, category_id: bill.category_id, subcategory_id: bill.subcategory_id, wallet_id: wallet, note: bill.name, bill_id: bill.id })
      celebrate(); onClose()
    } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) }
  }
  return (
    <Sheet title={`${bill.icon} ${bill.name}`} onClose={onClose}>
      <div className="field"><label htmlFor="pa">Nominal bulan ini (Rp)</label><input id="pa" type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
      <div className="field two">
        <div><label htmlFor="pd">Tanggal</label><input id="pd" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label htmlFor="pw">Rekening</label><select id="pw" value={wallet} onChange={(e) => setWallet(e.target.value)}>{data.wallets.map((w) => <option key={w.id} value={w.id}>{w.icon} {w.name}</option>)}</select></div>
      </div>
      <div className="field"><label htmlFor="pp">{bill.type === 'income' ? 'Masuk ke' : 'Dibayar oleh'}</label><select id="pp" value={person} onChange={(e) => setPerson(e.target.value)}>{whoOptions().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      {err && <p className="form-err">{err}</p>}
      <button className="btn btn-primary" disabled={busy || !(Number(amount) > 0)} onClick={pay}>{busy ? 'Menyimpan…' : 'Catat sekarang'}</button>
    </Sheet>
  )
}

export function BillForm({ bill, type = 'expense', data, onClose }) {
  const [f, setF] = useState(bill || { name: '', icon: type === 'income' ? '💼' : '🧾', type, amount: '', due_day: 1, category_id: '', wallet_id: data.wallets[0]?.id || '', person: isSolo() ? whoDefault() : 'piggy' })
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const cats = data.categories.filter((c) => c.type === f.type)
  const save = async () => {
    setBusy(true)
    const sub = data.categories.find((c) => c.id === f.category_id)?.has_subcategory ? data.subcategories.find((s) => s.category_id === f.category_id)?.id || null : null
    const p = { name: f.name.trim(), icon: f.icon, type: f.type, amount: Number(f.amount), due_day: Number(f.due_day), category_id: f.category_id, subcategory_id: sub, wallet_id: f.wallet_id || null, person: f.person }
    try { await (bill ? data.updateBill(bill.id, p) : data.addBill(p)); onClose() } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) }
  }
  const ok = f.name.trim() && Number(f.amount) > 0 && f.category_id && f.due_day >= 1 && f.due_day <= 31
  return (
    <Sheet title={bill ? 'Ubah jadwal rutin' : 'Jadwal rutin baru'} onClose={onClose}>
      <div className="field"><div className="type-toggle">
        <button type="button" className={f.type === 'expense' ? 'active expense' : ''} onClick={() => set({ type: 'expense', category_id: '' })}>Harus dibayar</button>
        <button type="button" className={f.type === 'income' ? 'active income' : ''} onClick={() => set({ type: 'income', category_id: '' })}>Akan masuk</button>
      </div></div>
      <div className="field"><label htmlFor="bn">Nama</label><input id="bn" type="text" value={f.name} placeholder="mis. Listrik rumah" onChange={(e) => set({ name: e.target.value })} /></div>
      <div className="field"><label>Ikon</label><div className="pick-row">{ICONS.map((i) => <button type="button" key={i} className={f.icon === i ? 'active' : ''} onClick={() => set({ icon: i })}>{i}</button>)}</div></div>
      <div className="field two">
        <div><label htmlFor="ba">Perkiraan (Rp)</label><input id="ba" type="number" inputMode="numeric" value={f.amount} onChange={(e) => set({ amount: e.target.value })} /></div>
        <div><label htmlFor="bd">Tiap tanggal</label><input id="bd" type="number" min="1" max="31" value={f.due_day} onChange={(e) => set({ due_day: e.target.value })} /></div>
      </div>
      <div className="field two">
        <div><label htmlFor="bc">Kategori</label><select id="bc" value={f.category_id || ''} onChange={(e) => set({ category_id: e.target.value })}><option value="">Pilih</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select></div>
        <div><label htmlFor="bw">Rekening</label><select id="bw" value={f.wallet_id || ''} onChange={(e) => set({ wallet_id: e.target.value })}>{data.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
      </div>
      <div className="field"><label htmlFor="bp">Tanggungan</label><select id="bp" value={f.person || 'piggy'} onChange={(e) => set({ person: e.target.value })}>{whoOptions().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      {err && <p className="form-err">{err}</p>}
      <button className="btn btn-primary" disabled={!ok || busy} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan jadwal'}</button>
      {bill && <button className="btn btn-danger" onClick={async () => { if (await ask(`Hapus jadwal "${bill.name}"? Transaksi yang sudah tercatat tetap ada.`)) { await data.deleteBill(bill.id); onClose() } }}>Hapus jadwal</button>}
    </Sheet>
  )
}

export default function Tagihan({ data, year, month }) {
  const [form, setForm] = useState(null)
  const [pay, setPay] = useState(null)
  if (!data.v3) return <NeedSQL />
  const list = billStatus(data.bills, data.transactions, year, month)
  const open = list.filter((b) => !b.paid); const done = list.filter((b) => b.paid)
  const owe = open.filter((b) => b.type === 'expense').reduce((s, b) => s + Number(b.amount), 0)
  return (
    <div>
      <div className="hero-card">
        <small>Masih harus dibayar di {MONTH_NAMES[month]}</small>
        <b className="num big">{formatRupiah(owe)}</b>
        <div className="bill-dots">{list.map((b) => <i key={b.id} className={b.paid ? 'on' : ''} title={b.name} />)}</div>
        <small>{done.length} dari {list.length} jadwal beres{open[0] ? `. Berikutnya ${open[0].name}, ${formatRupiahShort(open[0].amount)}.` : '.'}</small>
      </div>
      <Head icon="repeat" side={<button className="btn btn-small" onClick={() => setForm('new')}><Icon name="plus" size={18} />Jadwal</button>}>Belum beres</Head>
      {list.length === 0 && <div className="card empty-state"><p>Belum ada jadwal. Masukkan listrik, wifi, cicilan, atau gaji sekali saja. Tiap bulan tinggal tekan Bayar.</p></div>}
      {list.length > 0 && open.length === 0 && <div className="card empty-state"><p>Semua beres bulan ini. Santai dulu!</p></div>}
      <div className="bill-list">{open.map((b) => <BillRow key={b.id} b={b} onPay={setPay} onEdit={setForm} />)}</div>
      {done.length > 0 && <><Head icon="check">Sudah beres</Head><div className="bill-list">{done.map((b) => <BillRow key={b.id} b={b} onPay={setPay} onEdit={setForm} />)}</div></>}
      {form && <BillForm bill={form === 'new' ? null : data.bills.find((b) => b.id === form.id)} data={data} onClose={() => setForm(null)} />}
      {pay && <PaySheet bill={pay} data={data} onClose={() => setPay(null)} />}
    </div>
  )
}
