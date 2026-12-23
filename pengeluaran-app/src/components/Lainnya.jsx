import { useEffect, useState } from 'react'
import CalendarView from './CalendarView'
import TrendAnalysis from './TrendAnalysis'
import Settings from './Settings'
import SambungHP from './SambungHP'
import Icon from './Icon'
import World from '../world/World'
import { THEMES } from '../theme/themes'
import { toCSV } from '../lib/money'
import { PEOPLE } from '../config/people'
import { DEMO } from '../lib/ask'
import { isoOf } from '../lib/chatParser'

const MENU = [
  { id: 'theme', icon: 'theme', title: 'Tema', desc: 'Pilih tempat tinggal' },
  { id: 'phone', icon: 'phone', title: 'Sambungkan HP', desc: 'Notif bank otomatis' },
  { id: 'calendar', icon: 'calendar', title: 'Kalender', desc: 'Uang per hari' },
  { id: 'trend', icon: 'chart', title: 'Tren', desc: 'Grafik antar bulan' },
  { id: 'settings', icon: 'settings', title: 'Kategori', desc: 'Tambah dan hapus' },
  { id: 'export', icon: 'download', title: 'Unduh data', desc: 'Buka di Excel' },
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

export default function Lainnya({ data, year, month, actions, page, setPage, theme, setTheme, onOpenInbox }) {
  useEffect(() => { window.scrollTo(0, 0) }, [page])
  const [saved, setSaved] = useState(false)
  const open = (id) => {
    if (id !== 'export') return setPage(id)
    if (DEMO) { setSaved('Jalan di aplikasi asli'); return undefined }
    const url = URL.createObjectURL(new Blob([toCSV({ ...data, people: PEOPLE })], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = `bunny-cow-${isoOf(new Date())}.csv`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 4000); setSaved(true)
    return undefined
  }
  if (page) return (
    <div>
      <button className="back-link" onClick={() => setPage(null)}><Icon name="left" size={20} />Lainnya</button>
      {page === 'theme' && <ThemePicker theme={theme} onPick={setTheme} />}
      {page === 'phone' && <SambungHP data={data} onOpenInbox={onOpenInbox} />}
      {page === 'calendar' && <CalendarView transactions={data.transactions} year={year} month={month} />}
      {page === 'trend' && <TrendAnalysis transactions={data.transactions} categories={data.categories} />}
      {page === 'settings' && <Settings categories={data.categories} subcategories={data.subcategories} actions={actions} />}
    </div>
  )
  return (
    <div className="more-grid">
      {MENU.map((m) => (
        <button key={m.id} className="more-tile" onClick={() => open(m.id)}><Icon name={m.icon} size={34} /><b>{m.title}</b><small>{m.id === 'export' && saved ? (saved === true ? 'Terunduh' : saved) : m.desc}</small></button>
      ))}
    </div>
  )
}
