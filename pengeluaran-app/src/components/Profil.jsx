import { ask } from '../lib/ask'
import { useState } from 'react'
import AssetGoals from './AssetGoals'
import TransferSheet from './TransferSheet'
import Sheet, { NeedSQL } from './Sheet'
import PersonToggle from './PersonToggle'
import CountUp from './CountUp'
import Icon, { Head } from './Icon'
import { walletBalances } from '../lib/money'
import { formatRupiah, formatDateID } from '../lib/format'

const ICONS = ['💵', '🏦', '📱', '💳', '🐰', '🐮', '🧧', '💰']
const COLORS = ['#2F8F5B', '#2F78C4', '#C27A00', '#CF3577', '#7A55D0', '#B4452A']

function WalletForm({ wallet, data, onClose }) {
  const [f, setF] = useState({ name: wallet?.name || '', icon: wallet?.icon || '🏦', color: wallet?.color || COLORS[1], start: String(Number(wallet?.starting_balance) || '') })
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const save = async () => {
    setBusy(true)
    const p = { name: f.name.trim(), icon: f.icon, color: f.color, ...(data.v3 ? { starting_balance: Number(f.start) || 0 } : {}) }
    try { await (wallet ? data.updateWallet(wallet.id, p) : data.addWallet(p)); onClose() } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) }
  }
  return (
    <Sheet title={wallet ? wallet.name : 'Rekening baru'} onClose={onClose}>
      <div className="field"><label htmlFor="wn">Nama</label><input id="wn" type="text" value={f.name} placeholder="mis. BCA, GoPay" onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div className="field"><label>Ikon</label><div className="pick-row">{ICONS.map((i) => <button type="button" key={i} className={f.icon === i ? 'active' : ''} onClick={() => setF({ ...f, icon: i })}>{i}</button>)}</div></div>
      <div className="field"><label>Warna</label><div className="pick-row">{COLORS.map((c) => <button type="button" key={c} aria-label={c} className={f.color === c ? 'active' : ''} style={{ background: c }} onClick={() => setF({ ...f, color: c })} />)}</div></div>
      {data.v3 && <div className="field"><label htmlFor="ws">Saldo awal sebelum mulai mencatat (Rp)</label><input id="ws" type="number" inputMode="numeric" value={f.start} placeholder="0" onChange={(e) => setF({ ...f, start: e.target.value })} /></div>}
      {err && <p className="form-err">{err}</p>}
      <button className="btn btn-primary" disabled={!f.name.trim() || busy} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan rekening'}</button>
      {wallet && <button className="btn btn-danger" onClick={async () => { if (await ask(`Hapus rekening "${wallet.name}"? Transaksinya tetap ada, tapi catatan transfernya ikut terhapus.`)) { await data.deleteWallet(wallet.id); onClose() } }}>Hapus rekening</button>}
    </Sheet>
  )
}

export default function Profil({ data, goalActions }) {
  const [chapter, setChapter] = useState('wallets')
  const [person, setPerson] = useState('all')
  const [form, setForm] = useState(null)
  const [move, setMove] = useState(false)
  const { wallets, transactions, transfers } = data
  const bal = walletBalances(wallets, transactions, transfers, person)
  const total = Object.values(bal).reduce((a, b) => a + b, 0)
  const name = (id) => wallets.find((w) => w.id === id)?.name || '?'
  return (
    <div>
      <div className="chips">
        <button className={chapter === 'wallets' ? 'active' : ''} onClick={() => setChapter('wallets')}><Icon name="wallet" size={18} />Rekening</button>
        <button className={chapter === 'assets' ? 'active' : ''} onClick={() => setChapter('assets')}><Icon name="leaf" size={18} />Tabungan &amp; investasi</button>
      </div>
      {chapter === 'wallets' ? <>
        <PersonToggle value={person} onChange={setPerson} />
        <div className="hero-card">
          <small>{person === 'all' ? 'Total saldo berdua' : 'Arus uang tercatat, di luar saldo awal'}</small>
          <b className="num big"><CountUp value={total} format={formatRupiah} /></b>
          <div className="btn-row"><button className="btn btn-light" onClick={() => setMove(true)}><Icon name="transfer" size={18} />Pindah uang</button><button className="btn btn-light" onClick={() => setForm('new')}><Icon name="plus" size={18} />Rekening</button></div>
        </div>
        <div className="wallet-list">
          {wallets.map((w) => (
            <button key={w.id} className="wallet-card" style={{ '--c': w.color }} onClick={() => setForm(w)}>
              <span className="wallet-ico">{w.icon}</span><span><b>{w.name}</b><small>{Number(w.starting_balance) ? `Saldo awal ${formatRupiah(w.starting_balance)}` : 'Ketuk untuk atur saldo awal'}</small></span>
              <b className={`num ${bal[w.id] < 0 ? 'neg' : ''}`}>{formatRupiah(bal[w.id])}</b>
            </button>
          ))}
        </div>
        {!data.v3 && <NeedSQL />}
        {transfers.length > 0 && <>
          <Head icon="transfer">Riwayat pindah uang</Head>
          <div className="card">{transfers.slice(0, 12).map((t) => (
            <div key={t.id} className="tx-item"><div className="tx-info"><div className="tx-title">{name(t.from_wallet_id)} ke {name(t.to_wallet_id)}</div><div className="tx-meta">{formatDateID(t.date)}</div></div><b className="num">{formatRupiah(t.amount)}</b>
              <button className="icon-btn" aria-label="Hapus transfer" onClick={async () => { if (await ask('Hapus catatan pindah uang ini?')) data.deleteTransfer(t.id) }}><Icon name="trash" size={18} /></button></div>
          ))}</div>
        </>}
      </> : <AssetGoals section="assets" transactions={transactions} categories={data.categories} startingBalances={data.startingBalances} goals={data.goals} actions={goalActions} />}
      {form && <WalletForm wallet={form === 'new' ? null : form} data={data} onClose={() => setForm(null)} />}
      {move && <TransferSheet data={data} onClose={() => setMove(false)} />}
    </div>
  )
}
