import CountUp from './CountUp'
import PixelArt from '../world/PixelArt'
import { formatRupiah } from '../lib/format'

export const HUE = { wealth: '#8C7BA8', month: '#D9708A', wallets: '#B07A4E', assets: '#E07B96', invest: '#6C8FD0', things: '#7DAF74', cards: '#9A82D6', utang: '#D96A6A', piutang: '#4FA68C', income: '#C9A33C' }
// Kepala bab: angka utama, gambar pixel, dan tepi bawah bertangga.
export default function Hero({ id, label, value, sub, children }) {
  return (
    <div className="chap-hero" style={{ '--h': HUE[id] }}>
      <div><small>{label}</small><b className={`num big ${value < 0 ? 'neg' : ''}`}><CountUp value={value} format={formatRupiah} /></b>{sub && <small>{sub}</small>}</div>
      <PixelArt id={id} size={104} className="bob" />
      {children && <div className="chap-more">{children}</div>}
    </div>
  )
}
