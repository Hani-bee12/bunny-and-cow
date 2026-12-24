import { useEffect, useMemo, useRef, useState } from 'react'
import { isSupabaseConfigured } from './lib/supabaseClient'
import { useAppData } from './lib/useAppData'
import { useAuth } from './auth/useAuth'
import Gate from './auth/Gate'
import { invite, takeInvite } from './auth/undang'
import { setSolo } from './config/people'
import MonthSwitch from './components/MonthSwitch'
import Dashboard from './components/Dashboard'
import TransactionHistory from './components/TransactionHistory'
import Rencana from './components/Rencana'
import Profil from './components/Profil'
import Lainnya from './components/Lainnya'
import ChatLogger from './components/ChatLogger'
import InboxSheet from './components/InboxSheet'
import TransferSheet from './components/TransferSheet'
import TransactionForm from './components/TransactionForm'
import PasarMalam from './wrapped/PasarMalam'
import AskHost from './components/AskHost'
import { DEMO } from './lib/ask'
import Toast from './components/Toast'
import Icon from './components/Icon'
import CountUp from './components/CountUp'
import World, { isNight } from './world/World'
import Sprite from './world/Sprite'
import { applyTheme, savedThemeId } from './theme/themes'
import { computeStreak } from './lib/streak'
import { budgetWeather, safeToday, billStatus, monthTotals } from './lib/money'
import { formatRupiah, formatRupiahShort } from './lib/format'
import { play, setSound, soundOn, celebrate } from './lib/sound'
import { dueText } from './components/Tagihan'

const TABS = [
  { id: 'dashboard', label: 'Beranda', icon: 'home' },
  { id: 'history', label: 'Transaksi', icon: 'receipt' },
  { id: 'plan', label: 'Rencana', icon: 'target' },
  { id: 'profile', label: 'Aset', icon: 'wallet' },
  { id: 'more', label: 'Lainnya', icon: 'menu' },
]
const TITLES = { theme: 'Tema', phone: 'Sambungkan HP', calendar: 'Kalender', trend: 'Tren', settings: 'Kategori', account: 'Akun & pasangan', missions: 'Misi & lencana', remind: 'Pengingat', import: 'Impor mutasi', backup: 'Cadangan' }

// Teks yang dibagikan dari aplikasi lain: ?catat=...
function takeShared() {
  const q = new URLSearchParams(window.location.search)
  const text = [q.get('judul'), q.get('catat')].filter(Boolean).join(' ').trim()
  if (text) window.history.replaceState(null, '', window.location.pathname)
  return text
}

function SetupGuide() {
  return (
    <div className="app-shell">
      <div className="card setup-card">
        <h2 style={{ marginBottom: 10 }}>Hampir siap!</h2>
        <p style={{ color: 'var(--ink2)', lineHeight: 1.6 }}>
          Aplikasi ini butuh koneksi ke Supabase (database gratis) supaya data pengeluaran &amp; pemasukan
          kamu tersimpan dan bisa diakses dari HP mana saja. Ikuti langkah ini sekali saja:
        </p>
        <ol>
          <li>Buat akun gratis di <strong>supabase.com</strong>, lalu buat project baru.</li>
          <li>Buka <strong>SQL Editor</strong> di dashboard Supabase, paste isi file <code>supabase/schema.sql</code> dari folder project ini, lalu klik Run.</li>
          <li>Buka <strong>Project Settings → API</strong>, salin <code>Project URL</code> dan <code>anon public key</code>.</li>
          <li>Buat file <code>.env</code> di root project (contek dari <code>.env.example</code>), isi kedua nilai tadi.</li>
          <li>Jalankan ulang <code>npm run dev</code>, atau kalau sudah di-deploy ke Netlify, isi kedua variabel itu di <strong>Site settings → Environment variables</strong> lalu redeploy.</li>
        </ol>
        <p style={{ color: 'var(--ink3)', fontSize: 12.5 }}>
          Panduan lengkap ada di file README.md.
        </p>
      </div>
    </div>
  )
}

export default function App() {
  if (!isSupabaseConfigured) {
    return <SetupGuide />
  }
  return <Root />
}

applyTheme(savedThemeId())
takeInvite()
function Root() {
  const auth = useAuth()
  return <><AskHost /><Gate auth={auth}><MainApp key={auth.me?.rumah || 'x'} auth={auth} /></Gate></>
}

function MainApp({ auth }) {
  const data = useAppData()
  const me = auth.me?.person
  setSolo(auth.me?.anggota === 1 && !data.transactions.some((t) => t.person && t.person !== me) ? me : null)
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [tab, setTab] = useState(auth.s === 'in' && invite() ? 'more' : 'dashboard')
  const [part, setPart] = useState('budget')
  const [chapter, setChapter] = useState('wealth')
  const [page, setPage] = useState(auth.s === 'in' && invite() ? 'account' : null)
  const [preset, setPreset] = useState(null)
  const [theme, setThemeState] = useState(savedThemeId)
  const [sound, setSoundState] = useState(soundOn())
  const [chat, setChat] = useState(null) // { text?, photo? }
  const [sheet, setSheet] = useState(null) // inbox | transfer | wrapped
  const [form, setForm] = useState(null) // { tx }
  const [toast, setToast] = useState('')
  const lineNo = useRef({ piggy: 0, cow: 0 })
  const shared = useRef(null)

  useEffect(() => { applyTheme(theme) }, [theme])
  useEffect(() => {
    const click = (e) => { if (e.target.closest?.('button, select, [role=button]')) play('tap') }
    document.addEventListener('click', click)
    return () => document.removeEventListener('click', click)
  }, [])
  // Notif baru dari HP ikut muncul begitu aplikasi dibuka lagi.
  useEffect(() => {
    const back = () => { if (document.visibilityState === 'visible') { data.refresh(); auth.check() } }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [data.refresh]) // eslint-disable-line react-hooks/exhaustive-deps
  const ready = !data.loading && data.wallets.length > 0
  useEffect(() => {
    if (shared.current === null) shared.current = takeShared()
    if (ready && shared.current) { setChat({ text: shared.current }); shared.current = '' }
  }, [ready])

  const { streak, loggedToday } = useMemo(() => computeStreak(data.transactions), [data.transactions])
  const safe = useMemo(() => safeToday(data), [data.transactions, data.categories, data.bills]) // eslint-disable-line react-hooks/exhaustive-deps
  const weather = useMemo(() => budgetWeather(data.transactions, data.categories), [data.transactions, data.categories])

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2200) }
  const go = (id, p) => { setTab(id); setPage(id === 'more' ? p || null : null); if (id === 'plan') setPart(p || 'budget'); if (id === 'profile') setChapter(p || (data.v4 ? 'wealth' : 'wallets')); if (id === 'history') setPreset(null); window.scrollTo(0, 0) }
  const history = (p) => { setPreset(p); setTab('history'); setPage(null); window.scrollTo(0, 0) }

  // Bunny & Cow bicara soal angka yang beneran.
  const getLine = (who) => {
    const y = now.getFullYear(); const m = now.getMonth()
    const catMap = Object.fromEntries(data.categories.map((c) => [c.id, c]))
    const t = monthTotals(data.transactions, catMap, y, m, who)
    const bill = billStatus(data.bills, data.transactions, y, m).find((b) => !b.paid && b.type === 'expense')
    const lines = [
      t.expense ? `Aku sudah belanja ${formatRupiahShort(t.expense)} bulan ini.` : 'Aku belum belanja apa-apa bulan ini!',
      weather.over[0] ? `Psst, ${weather.over[0].name} sudah lewat budget.` : weather.text,
      ...(bill ? [`${bill.name} ${formatRupiahShort(bill.amount)}: ${dueText(bill).toLowerCase()}.`] : []),
      ...(t.alloc ? [`Aku sudah nabung ${formatRupiahShort(t.alloc)}. Bangga!`] : ['Nabung dikit yuk bulan ini.']),
      ...(data.goals[0] ? [`Ayo kejar ${data.goals[0].name}! Sudah ${Math.round((Number(data.goals[0].current_amount) / Number(data.goals[0].target_amount)) * 100)}%.`] : []),
      loggedToday ? 'Hari ini sudah nyatet. Hebat!' : 'Hari ini belum nyatet, lho.',
    ]
    const i = lineNo.current[who]++
    return lines[(i + (who === 'cow' ? 2 : 0)) % lines.length]
  }

  if (data.loading && data.wallets.length === 0) return <div className="loading-wrap"><Sprite id="piggy" size={56} face={false} className="hop" /><Sprite id="cow" size={56} face={false} className="hop b" /><span>Bunny &amp; Cow lagi bangun…</span></div>
  if (data.error) return (
    <div className="app-shell"><div className="card empty-state"><h3>Data belum bisa dimuat</h3><p>{data.error}</p><button className="btn btn-primary" onClick={data.refresh}>Coba lagi</button></div></div>
  )

  const actions = { addCategory: data.addCategory, updateCategory: data.updateCategory, deleteCategory: data.deleteCategory, addSubcategory: data.addSubcategory, deleteSubcategory: data.deleteSubcategory }
  const goalActions = {
    setStartingBalance: data.setStartingBalance, addGoal: data.addGoal, updateGoal: data.updateGoal, deleteGoal: data.deleteGoal,
    addGoalContribution: async (...a) => { await data.addGoalContribution(...a); celebrate(); flash('Tabungan goal bertambah!') },
  }
  const home = tab === 'dashboard'
  const title = page ? TITLES[page] : TABS.find((t) => t.id === tab).label
  const showMonth = !(tab === 'more' && page !== 'calendar') && tab !== 'profile'

  return (
    <div className="app">
      <Toast message={toast} />
      <header className={`sky ${home ? 'tall' : ''} ${isNight(theme) ? 'night' : 'day'}`}>
        <World theme={theme} weather={weather.sky} flowers={streak} getLine={getLine} onTap={(k) => play(k)} />
        <div className="sky-top">
          <div className="brand"><Sprite id="piggy" size={30} /><Sprite id="cow" size={30} /><h1>Bunny &amp; Cow</h1></div>
          <button className="icon-btn" aria-label={sound ? 'Matikan suara' : 'Nyalakan suara'} onClick={() => { setSound(!sound); setSoundState(!sound) }}><Icon name={sound ? 'sound' : 'mute'} /></button>
          <button className="icon-btn" aria-label="Ganti tema" onClick={() => { setTab('more'); setPage('theme') }}><Icon name="theme" /></button>
        </div>
        {home ? (
          <div className="sky-main">
            {safe.basis ? <>
              <span>{safe.left >= 0 ? 'Jatah aman hari ini' : 'Hari ini sudah lewat jatah'}</span>
              <b><CountUp value={Math.abs(Math.round(safe.left))} format={formatRupiah} /></b>
              <small>{safe.pool < 0 ? 'Uang bulan ini sudah terpakai semua.' : `${safe.spentToday ? `Terpakai ${formatRupiahShort(safe.spentToday)} hari ini, ` : ''}${safe.daysLeft} hari lagi sampai akhir bulan`}</small>
            </> : <><span>Jatah aman hari ini</span><b>Belum ada</b><small>Catat pemasukan bulan ini dulu, nanti dihitungkan.</small></>}
          </div>
        ) : <h2 className="sky-title">{title}</h2>}
      </header>

      <main className="app-shell">
        {DEMO && home && <p className="demo-note">Versi coba dengan data contoh. Bebas diutak-atik, tidak tersimpan.</p>}
        {data.offline && <p className="net-note"><Icon name="cloud" size={20} />{data.queue.length ? `Offline. ${data.queue.length} catatan akan terkirim sendiri.` : 'Offline. Transaksi baru tetap bisa dicatat.'}</p>}
        {data.queue.some((x) => x.gagal) && <p className="net-note bad"><Icon name="warn" size={20} />Ada catatan yang ditolak server. Cek di Transaksi, lalu ubah atau hapus.</p>}
        {auth.s === 'open' && home && <button type="button" className="net-note" onClick={() => go('more', 'account')}><Icon name="lock" size={20} />Data belum terkunci. Ketuk untuk melihat caranya.</button>}
        {showMonth && <MonthSwitch year={year} month={month} onChange={(y, m) => { setYear(y); setMonth(m) }} />}
        <div className="tab-pane" key={`${tab}-${page}`}>
          {home && <Dashboard data={data} year={year} month={month} streak={streak} loggedToday={loggedToday} inboxCount={data.inbox.length} onHistory={history} onNavigate={go} onChat={() => setChat({})} onPhoto={() => setChat({ photo: true })} onInbox={() => setSheet('inbox')} onTransfer={() => setSheet('transfer')} onWrapped={() => setSheet('wrapped')} />}
          {tab === 'history' && <TransactionHistory key={JSON.stringify(preset)} transactions={data.transactions} categories={data.categories} subcategories={data.subcategories} wallets={data.wallets} year={year} month={month} onEdit={(tx) => setForm({ tx })} initialFilters={preset} />}
          {tab === 'plan' && <Rencana data={data} part={part} setPart={setPart} transactions={data.transactions} categories={data.categories} startingBalances={data.startingBalances} goals={data.goals} year={year} month={month} actions={actions} goalActions={goalActions} onFlash={flash} />}
          {tab === 'profile' && <Profil data={data} goalActions={goalActions} chapter={!data.v4 && !['assets', 'month', 'income'].includes(chapter) ? 'wallets' : chapter} setChapter={setChapter} onNavigate={go} />}
          {tab === 'more' && <Lainnya data={data} year={year} month={month} actions={actions} page={page} setPage={setPage} theme={theme} setTheme={(t) => { setThemeState(t); play('trick') }} onOpenInbox={() => setSheet('inbox')} auth={auth} streak={streak} onImported={(m) => { flash(m); go('history') }} />}
        </div>
      </main>

      <button className="fab" onClick={() => setChat({})} aria-label="Catat transaksi"><Icon name="plus" size={32} /></button>
      <nav className="tabbar" aria-label="Menu utama">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}><Icon name={t.icon} size={24} />{t.label}</button>
        ))}
      </nav>

      {chat && <ChatLogger categories={data.categories} subcategories={data.subcategories} wallets={data.wallets} transactions={data.transactions} transfers={data.transfers} streak={streak} loggedToday={loggedToday} initialText={chat.text} autoPhoto={chat.photo} onSave={data.addTransaction} onClose={() => setChat(null)} onOpenForm={() => { setChat(null); setForm({ tx: null }) }} />}
      {sheet === 'inbox' && <InboxSheet inbox={data.inbox} data={data} onClose={() => setSheet(null)} onConnect={() => { setSheet(null); setTab('more'); setPage('phone') }} />}
      {sheet === 'transfer' && <TransferSheet data={data} onClose={() => setSheet(null)} />}
      {sheet === 'wrapped' && <PasarMalam data={data} onClose={() => setSheet(null)} />}
      {form && <TransactionForm categories={data.categories} subcategories={data.subcategories} wallets={data.wallets} initial={form.tx} onClose={() => setForm(null)}
        onSubmit={async (p) => { if (form.tx) { if (p.length > 1) await data.addTransaction(p.slice(1)); await data.updateTransaction(form.tx.id, p[0]); flash('Perubahan tersimpan') } else { const wait = await data.addTransaction(p); celebrate(); flash(wait ? 'Disimpan di HP dulu' : 'Transaksi tersimpan') } }}
        onDelete={async (id) => { await data.deleteTransaction(id); flash('Transaksi dihapus') }} />}
    </div>
  )
}
