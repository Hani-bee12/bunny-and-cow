import Sprite from '../world/Sprite'
import { formatRupiah, formatRupiahShort } from '../lib/format'

// Tiga botol susu. Kebutuhan dan Keinginan berkurang saat dipakai, Tabungan terisi saat menabung.
export default function Botol({ jars, clock, selected, onSelect }) {
  return (
    <div className="bottles">
      {jars.map((j) => {
        const save = j.id === 'save'
        const part = j.target ? j.spent / j.target : 0
        const level = Math.max(0, Math.min(1, save ? part : 1 - part))
        const safe = save ? clock.progress : 1 - clock.progress
        const on = selected === j.id
        return (
          <button key={j.id} type="button" className={`bottle ${on ? 'on' : ''}`} style={{ '--c': j.color, '--w': Math.max(0.8, Math.min(1.35, j.pct / 33)) }} aria-pressed={on} onClick={() => onSelect(on ? null : j.id)}>
            <span className="bottle-top">{on && <Sprite id="piggy" size={38} face={false} className="hop" />}{save && <Sprite id="cow" size={38} face={false} />}</span>
            <span className="bottle-neck" />
            <span className="bottle-glass">
              <span className="milk" style={{ height: `${level * 100}%` }}><i /></span>
              {clock.isCurrent && <span className="safe-line" style={{ bottom: `${safe * 100}%` }} />}
              <b>{j.pct}%</b>
            </span>
            <span className="bottle-name">{j.label}</span>
            <b className="num">{save ? formatRupiahShort(j.spent) : formatRupiahShort(Math.abs(j.remaining))}</b>
            <small className={!save && j.remaining < 0 ? 'neg' : ''}>{save ? `dari ${formatRupiahShort(j.target)}` : j.remaining < 0 ? 'lewat jatah' : clock.isCurrent ? `${formatRupiahShort(j.perDay)}/hari` : 'sisa'}</small>
          </button>
        )
      })}
    </div>
  )
}
export function BottleDetail({ jar, spend }) {
  const list = jar.cats.filter((c) => spend[c.id]).sort((a, b) => spend[b.id] - spend[a.id])
  return (
    <div className="bottle-detail">
      <p><b>{jar.label}</b> terpakai {formatRupiah(jar.spent)} dari {formatRupiah(Math.round(jar.target))}.</p>
      {list.map((c) => <div key={c.id} className="jar-cat-row"><span>{c.icon} {c.name}</span><b className="num">{formatRupiah(spend[c.id])}</b></div>)}
      {!list.length && <small>Belum ada transaksi di kantong ini.</small>}
    </div>
  )
}
