import { ask } from '../lib/ask'
import { useEffect, useRef, useState } from 'react'
import { play } from '../lib/sound'
import AssetGoals from './AssetGoals'
import TransferSheet from './TransferSheet'
import Sheet, { NeedSQL } from './Sheet'
import { isSolo } from '../config/people'
import PersonToggle from './PersonToggle'
import Icon, { Head } from './Icon'
import Kekayaan, { Investasi } from './Kekayaan'
import Utang from './Utang'
import Jalur from './Jalur'
import Pemasukan from './Pemasukan'
import Hero from './Hero'
import PixelArt from '../world/PixelArt'
import { cardState, dayText } from '../lib/wealth'
import { cashTotal, isCredit, walletBalances } from '../lib/money'
import { formatRupiah, formatDateID } from '../lib/format'

const ICONS = ['💵', '🏦', '📱', '💳', '🐰', '🐮', '🧧', '💰']
const COLORS = ['#2F8F5B', '#2F78C4', '#C27A00', '#CF3577', '#7A55D0', '#B4452A']

function WalletForm({ wallet, kind, data, onClose }) {
  const [f, setF] = useState({ name: wallet?.name || '', icon: wallet?.icon || '🏦', color: wallet?.color || COLORS[1], start: String(Math.abs(Number(wallet?.starting_balance)) || ''), kind: wallet?.kind || kind || 'cash', credit_limit: wallet?.credit_limit || '', due_day: wallet?.due_day || '' })
  const cc = f.kind === 'credit'
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const startNeg = !cc && Number(wallet?.starting_balance) < 0
  const save = async () => {
    setBusy(true)
    const p = { name: f.name.trim(), icon: f.icon, color: f.color, ...(data.v3 ? { starting_balance: (cc || startNeg ? -1 : 1) * (Number(f.start) || 0) } : {}), ...(data.v4 ? { kind: f.kind, credit_limit: cc ? Number(f.credit_limit) || null : null, due_day: cc ? Number(f.due_day) || null : null } : {}) }
    try { await (wallet ? data.updateWallet(wallet.id, p) : data.addWallet(p)); onClose() } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) }
  }
  return (
    <Sheet title={wallet ? wallet.name : cc ? 'Kartu kredit baru' : 'Rekening baru'} onClose={onClose}>
      <div className="field"><label htmlFor="wn">Nama</label><input id="wn" type="text" value={f.name} placeholder="mis. BCA, GoPay" onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div className="field"><label>Ikon</label><div className="pick-row">{ICONS.map((i) => <button type="button" key={i} className={f.icon === i ? 'active' : ''} onClick={() => setF({ ...f, icon: i })}>{i}</button>)}</div></div>
      <div className="field"><label>Warna</label><div className="pick-row">{COLORS.map((c) => <button type="button" key={c} aria-label={c} className={f.color === c ? 'active' : ''} style={{ background: c }} onClick={() => setF({ ...f, color: c })} />)}</div></div>
      {data.v3 && <div className="field"><label htmlFor="ws">{cc ? 'Tagihan sebelum mulai mencatat (Rp)' : 'Saldo awal sebelum mulai mencatat (Rp)'}</label><input id="ws" type="number" inputMode="numeric" value={f.start} placeholder="0" onChange={(e) => setF({ ...f, start: e.target.value })} /></div>}
      {cc && <div className="field two"><div><label htmlFor="wl">Limit (Rp)</label><input id="wl" type="number" inputMode="numeric" value={f.credit_limit} onChange={(e) => setF({ ...f, credit_limit: e.target.value })} /></div><div><label htmlFor="wd">Jatuh tempo tiap tanggal</label><input id="wd" type="number" min="1" max="31" value={f.due_day} onChange={(e) => setF({ ...f, due_day: e.target.value })} /></div></div>}
      {err && <p className="form-err">{err}</p>}
      <button className="btn btn-primary" disabled={!f.name.trim() || busy || (cc && f.due_day !== '' && !(f.due_day >= 1 && f.due_day <= 31))} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan rekening'}</button>
      {wallet && <button className="btn btn-danger" onClick={async () => { if (await ask(`Hapus rekening "${wallet.name}"? Transaksinya tetap ada, tapi catatan transfernya ikut terhapus.`)) { await data.deleteWallet(wallet.id); onClose() } }}>Hapus rekening</button>}
    </Sheet>
  )
}

export default function Profil({ data, goalActions, chapter, setChapter, onNavigate }) {
  const [person, setPerson] = useState('all')
  const [form, setForm] = useState(null)
  const [move, setMove] = useState(null)
  const { wallets, transactions, transfers } = data
  const bal = walletBalances(wallets, transactions, transfers, chapter === 'cards' ? 'all' : person)
  const total = cashTotal(wallets, bal)
  const cash = wallets.filter((w) => !isCredit(w)); const cards = wallets.filter(isCredit).map((w) => cardState(w, bal))
  const v = data.v4
  const tabs = [v && ['wealth', 'Ringkasan'], ['month', 'Bulan ini'], ['wallets', 'Rekening'], ['assets', 'Tabungan'], v && ['invest', 'Investasi'], v && ['things', 'Barang'], v && ['cards', 'Kartu'], v && ['utang', 'Utang'], v && ['piutang', 'Piutang'], ['income', 'Pemasukan']].filter(Boolean)
  const at = tabs.findIndex((t) => t[0] === chapter)
  const bar = useRef(null); const touch = useRef(null)
  useEffect(() => { const el = bar.current?.querySelector('.active'); if (el) bar.current.scrollTo({ left: el.offsetLeft - bar.current.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' }) }, [chapter])
  const swipe = {
    onTouchStart: (e) => { const t = e.touches[0]; touch.current = e.target.closest('input, select, .modal-backdrop, .chips') ? null : [t.clientX, t.clientY] },
    onTouchEnd: (e) => { if (!touch.current) return; const t = e.changedTouches[0]; const dx = t.clientX - touch.current[0]; const dy = t.clientY - touch.current[1]; touch.current = null; const to = tabs[at + (dx < 0 ? 1 : -1)]; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2 && to) { setChapter(to[0]); play('hop') } },
  }
  const name = (id) => wallets.find((w) => w.id === id)?.name || 'Luar'
  return (
    <div>
      <div className="chap-bar" ref={bar} role="tablist" aria-label="Bab aset">{tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={chapter === id} aria-label={label} title={label} className={chapter === id ? 'active' : ''} onClick={() => setChapter(id)}><PixelArt id={id} size={26} />{chapter === id && label}</button>)}</div>
      <div className="chap" key={chapter} {...swipe}>
      {chapter === 'month' && <Jalur data={data} onOpen={setChapter} onNavigate={onNavigate} />}
      {chapter === 'income' && <Pemasukan data={data} />}
      {chapter === 'wealth' && <Kekayaan data={data} onOpen={setChapter} />}
      {(chapter === 'invest' || chapter === 'things') && <Investasi key={chapter} data={data} invest={chapter === 'invest'} />}
      {(chapter === 'utang' || chapter === 'piutang') && <Utang key={chapter} kind={chapter} data={data} />}
      {chapter === 'wallets' && <>
        <Hero id="wallets" label={person === 'all' ? (isSolo() ? 'Total saldo' : 'Total saldo berdua') : 'Arus uang tercatat, di luar saldo awal'} value={total}>
          <div className="btn-row"><button className="btn btn-light" onClick={() => setMove({})}><Icon name="transfer" size={18} />Pindah uang</button><button className="btn btn-light" onClick={() => setForm('new')}><Icon name="plus" size={18} />Rekening</button></div>
        </Hero>
        <PersonToggle value={person} onChange={setPerson} />
        <div className="wallet-list">
          {cash.map((w) => (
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
      </>}
      {chapter === 'cards' && <>
        <Hero id="cards" label="Tagihan semua kartu" value={cards.reduce((x, c) => x + c.owe, 0)} sub={cards.length ? `${cards.length} kartu` : 'Belum ada kartu'} />
        <Head icon="card" side={<button className="btn btn-small" onClick={() => setForm('card')}><Icon name="plus" size={18} />Kartu</button>}>Kartunya</Head>
        {cards.length === 0 && <p className="card empty-state">Belanja pakai kartu tetap tercatat sebagai belanja. Tagihannya menumpuk di sini sampai dibayar.</p>}
        {cards.map((c) => (
          <div key={c.id} className="cc" style={{ '--c': c.color }}>
            <button type="button" className="cc-face" onClick={() => setForm(c)}><span className="cc-chip" /><b>{c.name}</b><span className="num cc-owe">{formatRupiah(c.owe)}</span><small>{c.owe === 0 ? 'Tidak ada tagihan' : c.due ? `Jatuh tempo ${dayText(c.inDays).toLowerCase()}` : 'Ketuk untuk isi jatuh tempo'}</small>
              {c.limit > 0 && <span className="cc-bar"><i style={{ width: `${Math.min(1, c.used) * 100}%` }} /></span>}{c.limit > 0 && <small>Sisa limit {formatRupiah(Math.max(0, c.limit - c.owe))}</small>}</button>
            {c.owe > 0 && <button className="btn btn-small wide" onClick={() => setMove({ to: c.id, amount: c.owe })}>Bayar tagihan</button>}
          </div>
        ))}
      </>}
      {chapter === 'assets' && <AssetGoals section="assets" transactions={transactions} categories={data.categories} startingBalances={data.startingBalances} goals={data.goals} actions={goalActions} />}
      </div>
      {form && <WalletForm wallet={typeof form === 'string' ? null : form} kind={form === 'card' ? 'credit' : 'cash'} data={data} onClose={() => setForm(null)} />}
      {move && <TransferSheet data={data} init={move} onClose={() => setMove(null)} />}
    </div>
  )
}
