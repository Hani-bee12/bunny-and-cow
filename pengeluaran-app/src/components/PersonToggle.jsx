import { isSolo, PEOPLE } from '../config/people'
import Sprite from '../world/Sprite'

export default function PersonToggle({ value, onChange }) {
  if (isSolo()) return null
  return (
    <div className="person-toggle" role="group" aria-label="Lihat punya siapa">
      <button type="button" aria-pressed={value === 'all'} className={value === 'all' ? 'active all' : ''} onClick={() => onChange('all')}><Sprite id="piggy" size={20} /><Sprite id="cow" size={20} />Berdua</button>
      {PEOPLE.map((p) => (
        <button type="button" key={p.id} aria-pressed={value === p.id} className={value === p.id ? 'active' : ''} style={value === p.id ? { background: p.color } : {}} onClick={() => onChange(p.id)}><Sprite id={p.id} size={20} />{p.name}</button>
      ))}
    </div>
  )
}
