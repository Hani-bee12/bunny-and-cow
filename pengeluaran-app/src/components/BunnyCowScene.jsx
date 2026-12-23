import Sprite from '../world/Sprite'

// Panggung pixel untuk Wrapped dan cerita kategori.
export default function BunnyCowScene({ piggyProp = '✨', cowProp = '✨' }) {
  return (
    <div className="stage" aria-hidden="true">
      <div className="stage-rays" />
      {Array.from({ length: 14 }, (_, i) => <i key={i} className="stage-bit" style={{ left: `${(i * 29) % 100}%`, animationDelay: `${-(i * 0.7) % 5}s`, background: ['#FFD04A', '#FFFFFF', '#FF8FC0', '#8FE3FF'][i % 4] }} />)}
      <div className="stage-floor" />
      <div className="stage-duo">
        <div className="stage-one"><span className="stage-prop">{piggyProp}</span><Sprite id="piggy" size={118} face={false} /></div>
        <div className="stage-one b"><span className="stage-prop">{cowProp}</span><Sprite id="cow" size={118} face={false} /></div>
      </div>
    </div>
  )
}
