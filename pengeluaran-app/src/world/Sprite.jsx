import { runs, spriteOf } from './sprites'

// Karakter pixel sebagai SVG tajam. face = kepala saja (untuk avatar dan logo).
export default function Sprite({ id = 'piggy', size = 28, face = true, className = '', title }) {
  const src = spriteOf(id)
  const rows = face ? src.slice(0, 13) : src
  const w = src[0].length
  const h = rows.length
  return (
    <svg className={`sprite ${className}`} width={(size * w) / 16} height={(size * h) / 16} viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {runs(rows).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={1.02} fill={r.c} />)}
    </svg>
  )
}
