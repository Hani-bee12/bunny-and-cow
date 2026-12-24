import { useState } from 'react'
import Icon, { Head } from './Icon'
import Hero from './Hero'
import Sheet from './Sheet'
import { ask } from '../lib/ask'
import { box } from '../lib/net'
import { play } from '../lib/sound'
import { isSolo, whoDefault, whoOptions } from '../config/people'
import { ASSET_KINDS, assetCost, assetValue, kindOf, wealth } from '../lib/wealth'
import { isoOf } from '../lib/chatParser'
import { formatDateID, formatRupiah, formatRupiahShort } from '../lib/format'

const SKIP = 'bc_kekayaan'
const GEMS = 20

export default function Kekayaan({ data, onOpen }) {
  const [skip, setSkip] = useState(() => box.get(SKIP, {}))
  const w = wealth(data, skip)
  const toggle = (r) => { const n = { ...skip, [r.id]: r.on }; setSkip(n); box.set(SKIP, n) }
  const all = w.have + w.owe
  const owed = all ? Math.round((w.owe / all) * GEMS) : 0
  const page = (r) => (r.id === 'cash' ? 'wallets' : r.id === 'kartu' ? 'cards' : r.id === 'utang' || r.id === 'piutang' ? r.id : r.id[0] === 'a' ? (ASSET_KINDS.find((k) => `a${k.id}` === r.id)?.invest ? 'invest' : 'things') : 'assets')
  return (
    <div>
      <Hero id="wealth" label={isSolo() ? 'Total kekayaan' : 'Total kekayaan berdua'} value={w.total}>
        <div className="gems" aria-hidden="true">{Array.from({ length: GEMS }, (_, i) => <i key={i} className={i >= GEMS - owed ? 'owe' : ''} style={{ animationDelay: `${i * 35}ms` }} />)}</div>
        <div className="gems-foot"><small>Punya <b>{formatRupiahShort(w.have)}</b></small><small>Utang <b>{formatRupiahShort(w.owe)}</b></small></div>
      </Hero>
      <div className="card">
        {w.rows.map((r) => (
          <div key={r.id} className={`wealth-row ${r.on ? '' : 'off'}`}>
            <button type="button" className="tick" role="checkbox" aria-checked={r.on} aria-label={`Hitung ${r.name}`} onClick={() => toggle(r)}><Icon name={r.on ? 'check' : 'plus'} size={16} /></button>
            <button type="button" className="wealth-main" onClick={() => onOpen(page(r))}><span>{r.icon} {r.name}{r.dup && !r.on && <small>Sudah dihitung lewat harga investasi</small>}</span><b className={`num ${r.value < 0 ? 'neg' : ''}`}>{formatRupiah(r.value)}</b></button>
          </div>
        ))}
      </div>
      <p className="jar-note">Centang untuk ikut dihitung. Goals tidak ditambahkan karena uangnya biasanya sudah ada di tabungan.</p>
    </div>
  )
}

function AssetForm({ asset, invest, data, onClose }) {
  const [f, setF] = useState(asset ? { ...asset } : { name: '', kind: invest ? 'emas' : 'kendaraan', qty: '', buy_price: '', price: '', person: whoDefault() })
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const k = kindOf(f); const many = !!k.unit
  const save = async () => {
    setBusy(true)
    const price = Number(f.price) || 0
    const p = { name: f.name.trim() || k.name, kind: f.kind, qty: many ? Number(f.qty) : 1, buy_price: Number(f.buy_price) || price, price, person: f.person || null, price_at: asset && Number(asset.price) === price ? asset.price_at : isoOf(new Date()) }
    try { await (asset ? data.updateAsset(asset.id, p) : data.addAsset(p)); play('coin'); onClose() } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) }
  }
  return (
    <Sheet title={asset ? asset.name : 'Tambah aset'} onClose={onClose}>
      <div className="field"><label>Jenis</label><div className="kind-grid">{ASSET_KINDS.filter((x) => !!x.invest === !!invest).map((x) => <button type="button" key={x.id} aria-pressed={f.kind === x.id} className={f.kind === x.id ? 'active' : ''} onClick={() => set({ kind: x.id })}><span>{x.icon}</span>{x.name}</button>)}</div></div>
      <div className="field"><label htmlFor="an">Nama</label><input id="an" type="text" value={f.name} placeholder={`mis. ${k.id === 'emas' ? 'Antam' : k.id === 'kendaraan' ? 'Motor' : k.name}`} onChange={(e) => set({ name: e.target.value })} /></div>
      <div className="field two">
        {many && <div><label htmlFor="aq">Jumlah ({k.unit})</label><input id="aq" type="number" inputMode="decimal" step="any" value={f.qty} onChange={(e) => set({ qty: e.target.value })} /></div>}
        <div><label htmlFor="ab">Harga beli{many ? ` per ${k.unit}` : ''} (Rp)</label><input id="ab" type="number" inputMode="decimal" step="any" value={f.buy_price} onChange={(e) => set({ buy_price: e.target.value })} /></div>
      </div>
      <div className="field two">
        <div><label htmlFor="ap">Harga sekarang{many ? ` per ${k.unit}` : ''} (Rp)</label><input id="ap" type="number" inputMode="decimal" step="any" value={f.price} onChange={(e) => set({ price: e.target.value })} /></div>
        <div><label htmlFor="aw">Punya</label><select id="aw" value={f.person || whoDefault()} onChange={(e) => set({ person: e.target.value })}>{whoOptions().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      </div>
      {err && <p className="form-err">{err}</p>}
      <button className="btn btn-primary" disabled={busy || !(Number(f.price) > 0) || (many && !(Number(f.qty) > 0))} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan aset'}</button>
      {asset && <button className="btn btn-danger" onClick={async () => { if (await ask(`Hapus ${asset.name} dari daftar aset?`)) { await data.deleteAsset(asset.id); onClose() } }}>Hapus aset</button>}
    </Sheet>
  )
}

export function Investasi({ data, invest }) {
  const list = data.assets.filter((a) => !!kindOf(a).invest === !!invest)
  const [form, setForm] = useState(null)
  const val = list.reduce((s, a) => s + assetValue(a), 0)
  const inv = invest ? list : []
  const gain = inv.reduce((s, a) => s + assetValue(a) - assetCost(a), 0); const cost = inv.reduce((s, a) => s + assetCost(a), 0)
  return (
    <div>
      <Hero id={invest ? 'invest' : 'things'} label={invest ? 'Nilai investasi sekarang' : 'Nilai barang sekarang'} value={val} sub={list.length ? '' : 'Belum ada yang dicatat'}>
        {cost > 0 && <small>Investasi {gain >= 0 ? 'untung' : 'rugi'} <b className={gain < 0 ? 'neg' : 'pos'}>{formatRupiah(Math.abs(gain))} ({Math.abs((gain / cost) * 100).toFixed(1).replace('.', ',')}%)</b></small>}
      </Hero>
      <Head icon="coins" side={<button className="btn btn-small" onClick={() => setForm('new')}><Icon name="plus" size={18} />Aset</button>}>Yang dimiliki</Head>
      {list.length === 0 && <div className="card empty-state"><p>{invest ? 'Emas, reksadana, saham, atau kripto. Harganya kamu perbarui sendiri kapan pun.' : 'Motor, mobil, rumah, tanah, atau barang yang bisa dijual lagi.'}</p></div>}
      <div className="wallet-list">{list.map((a) => {
        const g = assetValue(a) - assetCost(a); const k = kindOf(a)
        const old = Math.round((Date.now() - new Date(a.price_at)) / 864e5)
        return <button key={a.id} className="wallet-card" style={{ '--c': 'var(--second)' }} onClick={() => setForm(a)}><span className="wallet-ico">{k.icon}</span>
          <span><b>{a.name}</b><small>{k.unit ? `${Number(a.qty).toLocaleString('id-ID')} ${k.unit}, ` : ''}{old > 30 ? `harga ${old} hari lalu, ketuk untuk perbarui` : `harga ${formatDateID(a.price_at)}`}</small></span>
          <span className="right"><b className="num">{formatRupiahShort(assetValue(a))}</b>{k.invest && g !== 0 && <small className={g > 0 ? 'pos' : 'neg'}>{g > 0 ? '▲' : '▼'} {formatRupiahShort(Math.abs(g))}</small>}</span></button>
      })}</div>
      {form && <AssetForm invest={invest} asset={form === 'new' ? null : form} data={data} onClose={() => setForm(null)} />}
    </div>
  )
}
