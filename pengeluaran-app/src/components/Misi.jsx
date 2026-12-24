import { useEffect, useMemo, useState } from 'react'
import Icon, { Head } from './Icon'
import Sprite from '../world/Sprite'
import { box } from '../lib/net'
import { badges, weekMissions } from '../lib/missions'
import { celebrate } from '../lib/sound'

const KEY = 'bc_misi'
export const claims = () => box.get(KEY, {})
export function openMissions(data) { const w = weekMissions(data); const c = claims()[w.key] || []; return { ...w, claimed: c, ready: w.list.filter((m) => m.done && !c.includes(m.id)).length } }

export default function Misi({ data, streak }) {
  const [got, setGot] = useState(claims)
  const w = useMemo(() => weekMissions(data), [data.transactions, data.bills, data.categories]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => badges(data, streak), [data.transactions, data.goals, data.categories, streak]) // eslint-disable-line react-hooks/exhaustive-deps
  const mine = got[w.key] || []; const stars = Object.values(got).flat().length
  const [seen] = useState(() => box.get('bc_lencana', []))
  useEffect(() => { const now = list.filter((b) => b.done).map((b) => b.id); if (now.some((id) => !seen.includes(id))) celebrate(); box.set('bc_lencana', now) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const take = (id) => { const n = { ...got, [w.key]: [...mine, id] }; setGot(n); box.set(KEY, n); celebrate() }
  return (
    <div>
      <div className="hero-card mission-hero"><Sprite id="piggy" size={64} face={false} className={mine.length ? 'hop' : ''} /><div><small>Bintang terkumpul</small><b className="num big">{stars}</b><small>{w.left === 1 ? 'Minggu ini berakhir malam ini' : `${w.left} hari lagi sampai misi berganti`}</small></div><Sprite id="cow" size={64} face={false} className={mine.length ? 'hop b' : ''} /></div>
      {w.list.map((m) => {
        const took = mine.includes(m.id)
        return (
          <div key={m.id} className={`card mission ${m.done ? 'done' : ''}`}>
            <span className="mission-ico"><Icon name={took ? 'star' : m.icon} size={28} /></span>
            <div><b>{m.title}</b><small>{m.desc}</small>
              <span className="steps-dots" aria-label={`${Math.min(m.have, m.goal)} dari ${m.goal}`}>{Array.from({ length: m.goal }, (_, i) => <i key={i} className={i < m.have ? 'on' : ''} />)}</span></div>
            {m.done ? (took ? <small className="got">Diambil</small> : <button className="btn btn-small pulse" onClick={() => take(m.id)}>Ambil</button>) : <b className="num">{m.have}/{m.goal}</b>}
          </div>
        )
      })}
      <Head icon="trophy" side={<span className="hint">{list.filter((b) => b.done).length} dari {list.length}</span>}>Lencana</Head>
      <div className="badge-grid">{list.map((b) => (
        <div key={b.id} className={`badge ${b.done ? 'on' : ''}`}><span><Icon name={b.icon} size={34} /></span><b>{b.name}</b><small>{b.done || b.goal === 1 ? b.desc : `${Math.min(b.have, b.goal)}${b.unit || ''} / ${b.goal}${b.unit || ''}`}</small></div>
      ))}</div>
      <p className="jar-note">Misi dihitung dari catatan kalian berdua. Bintang yang diambil tersimpan di HP ini.</p>
    </div>
  )
}
