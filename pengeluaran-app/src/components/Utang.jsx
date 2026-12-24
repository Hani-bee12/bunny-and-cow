import { useState } from 'react'
import Icon, { Head } from './Icon'
import Sheet from './Sheet'
import Hero from './Hero'
import { ask } from '../lib/ask'
import { celebrate, play } from '../lib/sound'
import { persons, whoDefault, whoOptions } from '../config/people'
import { isCredit } from '../lib/money'
import { dayText, debtList } from '../lib/wealth'
import { isoOf } from '../lib/chatParser'
import { formatDateID, formatRupiah } from '../lib/format'

const me = () => { try { return localStorage.getItem('bc_person') || 'piggy' } catch { return 'piggy' } }
const cash = (data) => data.wallets.filter((w) => !isCredit(w))

function DebtForm({ data, debt, kind, onClose }) {
  const [f, setF] = useState(debt ? { ...debt, due_date: debt.due_date || '' } : { kind, name: '', principal: '', due_date: '', person: whoDefault(), wallet: '' })
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const set = (p) => setF((x) => ({ ...x, ...p })); const utang = f.kind === 'utang'
  const save = async () => {
    setBusy(true)
    const p = { kind: f.kind, name: f.name.trim(), principal: Number(f.principal), due_date: f.due_date || null, person: f.person || null }
    try {
      if (debt) await data.updateDebt(debt.id, p)
      else {
        const id = crypto.randomUUID()
        await data.addDebt({ id, ...p })
        if (f.wallet) await data.addTransfer({ debt_id: id, amount: p.principal, date: isoOf(new Date()), person: me(), note: `${utang ? 'Pinjam dari' : 'Dipinjam'} ${p.name}`, from_wallet_id: utang ? null : f.wallet, to_wallet_id: utang ? f.wallet : null })
      }
      play('trick'); onClose()
    } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) }
  }
  return (
    <Sheet title={debt ? debt.name : utang ? 'Catat utang' : 'Catat piutang'} onClose={onClose}>
            <div className="field"><label htmlFor="dn">{utang ? 'Ke siapa, atau cicilan apa' : 'Siapa yang pinjam'}</label><input id="dn" type="text" value={f.name} placeholder={utang ? 'mis. Cicilan motor' : 'mis. Rina'} onChange={(e) => set({ name: e.target.value })} /></div>
      <div className="field two">
        <div><label htmlFor="dp">{debt ? 'Jumlah awal (Rp)' : 'Sisa sekarang (Rp)'}</label><input id="dp" type="number" inputMode="numeric" value={f.principal} onChange={(e) => set({ principal: e.target.value })} /></div>
        <div><label htmlFor="dd">Jatuh tempo (opsional)</label><input id="dd" type="date" value={f.due_date} onChange={(e) => set({ due_date: e.target.value })} /></div>
      </div>
      <div className="field"><label htmlFor="dw">Tanggungan</label><select id="dw" value={f.person || whoDefault()} onChange={(e) => set({ person: e.target.value })}>{whoOptions().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      {!debt && <div className="field"><label htmlFor="dr">{utang ? 'Uangnya baru masuk ke rekening?' : 'Uangnya baru keluar dari rekening?'}</label><select id="dr" value={f.wallet} onChange={(e) => set({ wallet: e.target.value })}><option value="">Tidak, ini sudah lama atau berupa barang</option>{cash(data).map((w) => <option key={w.id} value={w.id}>Ya, {w.name}</option>)}</select></div>}
      {err && <p className="form-err">{err}</p>}
      <button className="btn btn-primary" disabled={busy || !f.name.trim() || !(Number(f.principal) > 0)} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
      {debt && <button className="btn btn-danger" onClick={async () => { if (await ask(`Hapus "${debt.name}"? Pembayaran yang sudah tercatat tetap ada di rekening.`)) { await data.deleteDebt(debt.id); onClose() } }}>Hapus catatan ini</button>}
    </Sheet>
  )
}

function PayDebt({ data, d, onClose }) {
  const cats = data.categories.filter((c) => c.type === 'expense' && !c.is_allocation)
  const [amount, setAmount] = useState(''); const [wallet, setWallet] = useState(cash(data)[0]?.id || ''); const [person, setPerson] = useState(me())
  const [cat, setCat] = useState(cats.find((c) => /cicilan/i.test(c.name))?.id || cats[0]?.id || '')
  const [date, setDate] = useState(isoOf(new Date())); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const utang = d.kind === 'utang'; const n = Number(amount)
  const save = async () => {
    setBusy(true)
    const sub = data.categories.find((c) => c.id === cat)?.has_subcategory ? data.subcategories.find((s) => s.category_id === cat)?.id || null : null
    try {
      if (d.asSpend) await data.addTransaction({ type: 'expense', person, amount: n, date, category_id: cat, subcategory_id: sub, wallet_id: wallet, note: d.name, debt_id: d.id })
      else await data.addTransfer({ debt_id: d.id, amount: n, date, person: person === 'both' ? me() : person, note: `${utang ? 'Bayar' : 'Dibayar'} ${d.name}`, from_wallet_id: utang ? wallet : null, to_wallet_id: utang ? null : wallet })
      celebrate(); onClose()
    } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) }
  }
  return (
    <Sheet title={utang ? `Bayar ${d.name}` : `Terima dari ${d.name}`} onClose={onClose}>
      <p className="muted">Sisa {formatRupiah(d.left)}. {d.asSpend ? 'Dicatat juga sebagai belanja.' : 'Tidak dihitung sebagai belanja atau pemasukan.'}</p>
      <div className="field" style={{ marginTop: 12 }}><label htmlFor="ya">Nominal (Rp)</label><input id="ya" type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} /><button type="button" className="link" onClick={() => setAmount(String(d.left))}>Lunasi semua</button></div>
      <div className="field two">
        <div><label htmlFor="yd">Tanggal</label><input id="yd" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label htmlFor="yw">Rekening</label><select id="yw" value={wallet} onChange={(e) => setWallet(e.target.value)}>{(d.asSpend ? data.wallets : cash(data)).map((w) => <option key={w.id} value={w.id}>{w.icon} {w.name}</option>)}</select></div>
      </div>
      <div className="field two">
        {d.asSpend && <div><label htmlFor="yc">Kategori</label><select id="yc" value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select></div>}
        <div><label htmlFor="yp">Siapa</label><select id="yp" value={person} onChange={(e) => setPerson(e.target.value)}>{(d.asSpend ? whoOptions() : persons()).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      </div>
      {n > d.left && <p className="form-err">Lebih besar dari sisanya.</p>}{err && <p className="form-err">{err}</p>}
      <button className="btn btn-primary" disabled={busy || !(n > 0) || n > d.left || !wallet} onClick={save}>{busy ? 'Menyimpan…' : 'Catat pembayaran'}</button>
    </Sheet>
  )
}

// Rantai yang putus satu per satu setiap dicicil.
const Chain = ({ part }) => <div className="chain" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} className={i < Math.floor(part * 12 + 1e-6) ? 'off' : ''} />)}</div>

export default function Utang({ data, kind }) {
  const [form, setForm] = useState(null); const [pay, setPay] = useState(null); const [open, setOpen] = useState(null)
  const list = debtList(data).filter((d) => d.kind === kind); const live = list.filter((d) => d.left > 0); const done = list.filter((d) => d.left <= 0)
  const sum = live.reduce((s, d) => s + d.left, 0); const utang = kind === 'utang'
  const now = new Date(); const inDays = (d) => Math.round((new Date(`${d.due_date}T00:00`) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5)
  const card = (d) => (
    <div key={d.id} className="card debt-card">
      <div className="goal-head"><span className="wallet-ico" style={{ '--c': d.kind === 'utang' ? 'var(--expense)' : 'var(--income)' }}>{d.kind === 'utang' ? '🤲' : '🫴'}</span>
        <button type="button" className="debt-title" onClick={() => setForm(d)}><b>{d.name}</b><small>{d.kind === 'utang' ? 'Kita berutang' : 'Orang berutang'}{d.due_date ? `, ${d.left > 0 ? dayText(inDays(d)).toLowerCase() : formatDateID(d.due_date)}` : ''}</small></button>
        <b className="num debt-left">{d.left > 0 ? formatRupiah(d.left) : 'Lunas'}</b></div>
      <Chain part={d.paid / Number(d.principal)} />
      <div className="jar-foot"><small>Dibayar {formatRupiah(d.paid)} dari {formatRupiah(d.principal)}</small>{d.pays.length > 0 && <button className="link" onClick={() => setOpen(open === d.id ? null : d.id)}>Riwayat</button>}</div>
      {open === d.id && d.pays.map((p) => <div key={p.id} className="jar-cat-row"><span>{formatDateID(p.date)}</span><b className="num">{formatRupiah(p.amount)}</b></div>)}
      {d.left > 0 && <button className="btn btn-small wide" onClick={() => setPay(d)}>{d.kind === 'utang' ? 'Bayar' : 'Terima pembayaran'}</button>}
    </div>
  )
  return (
    <div>
      <Hero id={kind} label={utang ? 'Harus kita bayar' : 'Akan kembali ke kita'} value={sum} sub={live.length ? `${live.length} catatan belum lunas` : utang ? 'Bebas utang' : 'Tidak ada yang berutang'} />
      <Head icon="scale" side={<button className="btn btn-small" onClick={() => setForm('new')}><Icon name="plus" size={18} />Catat</button>}>Belum lunas</Head>
      {live.length === 0 && <div className="card empty-state"><p>{done.length ? 'Semua lunas. Rantainya sudah putus!' : utang ? 'Cicilan, pinjaman, atau paylater. Tiap dibayar, satu mata rantainya putus.' : 'Catat uang yang dipinjam orang supaya tidak lupa menagih.'}</p></div>}
      {live.map(card)}
      {done.length > 0 && <><Head icon="check">Sudah lunas</Head>{done.map(card)}</>}
      {form && <DebtForm kind={kind} data={data} debt={form === 'new' ? null : data.debts.find((x) => x.id === form.id)} onClose={() => setForm(null)} />}
      {pay && <PayDebt data={data} d={pay} onClose={() => setPay(null)} />}
    </div>
  )
}
