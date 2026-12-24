import { useState } from 'react'
import Sheet, { NeedSQL } from './Sheet'
import Icon from './Icon'
import { persons } from '../config/people'
import { walletBalances } from '../lib/money'
import { isoOf } from '../lib/chatParser'
import { formatRupiah } from '../lib/format'
import { celebrate } from '../lib/sound'

export default function TransferSheet({ data, init = {}, onClose }) {
  const w = data.wallets
  const [from, setFrom] = useState((init.to ? w.find((x) => x.kind !== 'credit' && /bank|bca|bri|bni|mandiri/i.test(x.name))?.id || w.find((x) => x.kind !== 'credit')?.id : w[1]?.id || w[0]?.id) || '')
  const [to, setTo] = useState(init.to || w[0]?.id || '')
  const [amount, setAmount] = useState(init.amount ? String(init.amount) : '')
  const [date, setDate] = useState(isoOf(new Date()))
  const [person, setPerson] = useState(() => { try { return localStorage.getItem('bc_person') || 'piggy' } catch { return 'piggy' } })
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const bal = walletBalances(w, data.transactions, data.transfers)
  const save = async () => {
    setBusy(true)
    try { await data.addTransfer({ from_wallet_id: from, to_wallet_id: to, amount: Number(amount), date, person }); celebrate(); onClose() } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) }
  }
  const side = (label, val, set) => (
    <div className="tf-side"><label>{label}<select value={val} onChange={(e) => set(e.target.value)}>{w.map((x) => <option key={x.id} value={x.id}>{x.icon} {x.name}</option>)}</select></label><small className="num">{formatRupiah(bal[val])}</small></div>
  )
  return (
    <Sheet title="Pindah uang" onClose={onClose}>
      {!data.v3 ? <NeedSQL /> : w.length < 2 ? <p>Butuh minimal dua rekening. Tambah dulu di tab Aset.</p> : <>
        <p className="muted">Untuk tarik tunai, top up e-wallet, pindah bank, atau bayar kartu kredit. Tidak dihitung sebagai belanja.</p>
        <div className="tf-box">{side('Dari', from, setFrom)}<button type="button" className="icon-btn" aria-label="Tukar arah" onClick={() => { setFrom(to); setTo(from) }}><Icon name="transfer" /></button>{side('Ke', to, setTo)}</div>
        <div className="field"><label htmlFor="ta">Nominal (Rp)</label><input id="ta" type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
        <div className="field two">
          <div><label htmlFor="td">Tanggal</label><input id="td" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div><label htmlFor="tp">Siapa</label><select id="tp" value={person} onChange={(e) => setPerson(e.target.value)}>{persons().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        </div>
        {from === to && <p className="form-err">Pilih dua rekening yang berbeda.</p>}
        {err && <p className="form-err">{err}</p>}
        <button className="btn btn-primary" disabled={busy || from === to || !(Number(amount) > 0)} onClick={save}>{busy ? 'Menyimpan…' : 'Pindahkan'}</button>
      </>}
    </Sheet>
  )
}
