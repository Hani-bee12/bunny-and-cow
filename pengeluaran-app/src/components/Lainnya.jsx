import { useEffect } from 'react'
import CalendarView from './CalendarView'
import TrendAnalysis from './TrendAnalysis'
import Settings from './Settings'
import SambungHP from './SambungHP'
import Icon from './Icon'
import World from '../world/World'
import { THEMES } from '../theme/themes'
import { DEMO } from '../lib/ask'
import Misi from './Misi'
import Impor from './Impor'
import Cadangan from './Cadangan'
import Pengingat from './Pengingat'
import Akun from '../auth/Akun'

const MENU = [
  { id: 'theme', icon: 'theme', title: 'Tema', desc: 'Pilih tempat tinggal' },
  { id: 'account', icon: 'lock', title: 'Akun & pasangan', desc: 'Undang, PIN, keluar' },
  { id: 'missions', icon: 'trophy', title: 'Misi & lencana', desc: 'Tantangan mingguan' },
  { id: 'remind', icon: 'bell', title: 'Pengingat', desc: 'Pasang di kalender HP' },
  { id: 'phone', icon: 'phone', title: 'Sambungkan HP', desc: 'Notif bank otomatis' },
  { id: 'calendar', icon: 'calendar', title: 'Kalender', desc: 'Uang per hari' },
  { id: 'trend', icon: 'chart', title: 'Tren', desc: 'Grafik antar bulan' },
  { id: 'settings', icon: 'settings', title: 'Kategori', desc: 'Termasuk kantong 50/30/20' },
  { id: 'import', icon: 'upload', title: 'Impor mutasi', desc: 'Dari file CSV bank' },
  { id: 'backup', icon: 'shield', title: 'Cadangan', desc: 'Unduh dan pulihkan' },
]

export function ThemePicker({ theme, onPick }) {
  return (
    <div className="theme-grid">
      {THEMES.map((t) => (
        <button key={t.id} type="button" aria-pressed={theme === t.id} className={`theme-card ${theme === t.id ? 'active' : ''}`} style={{ '--tc': t.vars.primary, '--ts': t.vars.surface, '--ti': t.vars.ink }} onClick={() => onPick(t.id)}>
          <span className="theme-view"><World theme={t.id} still /></span>
          <span className="theme-name"><b>{t.name}</b><small>{t.desc}</small></span>
          {theme === t.id && <span className="theme-on"><Icon name="check" size={18} />Dipakai</span>}
        </button>
      ))}
    </div>
  )
}

export default function Lainnya({ data, year, month, actions, page, setPage, theme, setTheme, onOpenInbox, auth, streak, onImported }) {
  useEffect(() => { window.scrollTo(0, 0) }, [page])
  if (page) return (
    <div>
      <button className="back-link" onClick={() => setPage(null)}><Icon name="left" size={20} />Lainnya</button>
      {page === 'theme' && <ThemePicker theme={theme} onPick={setTheme} />}
      {page === 'phone' && <SambungHP data={data} onOpenInbox={onOpenInbox} />}
      {page === 'calendar' && <CalendarView transactions={data.transactions} year={year} month={month} />}
      {page === 'trend' && <TrendAnalysis transactions={data.transactions} categories={data.categories} />}
      {page === 'account' && <Akun auth={auth} pending={data.queue.length} />}
      {page === 'missions' && <Misi data={data} streak={streak} />}
      {page === 'remind' && <Pengingat data={data} />}
      {page === 'import' && <Impor data={data} demo={DEMO} onDone={onImported} />}
      {page === 'backup' && <Cadangan data={data} />}
      {page === 'settings' && <Settings categories={data.categories} subcategories={data.subcategories} actions={actions} />}
    </div>
  )
  return (
    <div className="more-grid">
      {MENU.map((m) => (
        <button key={m.id} className="more-tile" onClick={() => setPage(m.id)}><Icon name={m.icon} size={34} /><b>{m.title}</b><small>{m.desc}</small></button>
      ))}
    </div>
  )
}
