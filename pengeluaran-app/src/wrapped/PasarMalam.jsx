import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon'
import CountUp from '../components/CountUp'
import Sprite from '../world/Sprite'
import { wrappedStats } from '../lib/wrappedStats'
import { formatRupiah as rp, formatRupiahShort as rs, formatDateID } from '../lib/format'
import { DEMO } from '../lib/ask'
import { play, buzz } from '../lib/sound'
import { guessLine, balloonLine, rideLine, tugLine, clawLine, powerLine, LEVELS } from './copy'
import { drawStrip } from './strip'
import { isSolo } from '../config/people'
import './pasar.css'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function Loket({ data, cfg, setCfg, tone, setTone, s, next }) {
  const [torn, setTorn] = useState(false)
  const move = (d) => setCfg((c) => { if (c.mode === 'year') return { ...c, year: c.year + d }; const x = new Date(c.year, c.month + d, 1); return { ...c, year: x.getFullYear(), month: x.getMonth() } })
  const tear = () => { setTorn(true); play('tear'); buzz(20); setTimeout(next, reduced() ? 50 : 750) }
  const now = new Date(); const last = cfg.mode === 'year' ? cfg.year >= now.getFullYear() : cfg.year * 12 + cfg.month >= now.getFullYear() * 12 + now.getMonth()
  return <>
    <h2>Selamat datang di Pasar Malam</h2>
    <div className="pm-stage">
      <div className={`ticket ${torn ? 'torn' : ''}`}>
        <div className="ticket-main"><div className="ticket-duo"><Sprite id="piggy" size={62} face={false} /><Sprite id="cow" size={62} face={false} /></div><b>{s.label}</b><small>{s.count} catatan siap dimainkan</small></div>
        <div className="ticket-stub"><span>{isSolo() ? 'SATU' : 'BERDUA'}</span></div>
      </div>
    </div>
    <div className="pm-panel">
      <div className="seg">{[['month', 'Bulanan'], ['year', 'Tahunan']].map(([k, l]) => <button key={k} aria-pressed={cfg.mode === k} onClick={() => setCfg((c) => ({ ...c, mode: k }))}>{l}</button>)}</div>
      <div className="pm-period"><button aria-label="Sebelumnya" onClick={() => move(-1)}><Icon name="left" /></button><b>{s.label}</b><button aria-label="Berikutnya" disabled={last} onClick={() => move(1)}><Icon name="right" /></button></div>
      <div className="seg">{[['manis', 'Komentar manis'], ['pedas', 'Komentar pedas']].map(([k, l]) => <button key={k} aria-pressed={tone === k} onClick={() => setTone(k)}>{l}</button>)}</div>
      <button className="pm-go" disabled={!s.expense || torn} onClick={tear}>{s.expense ? 'Sobek tiketnya' : 'Belum ada belanja di sini'}</button>
    </div>
  </>
}

function Tebak({ s, tone, done }) {
  const step = s.expense > 5e6 ? 100000 : 25000
  const max = useMemo(() => Math.ceil((s.expense * (1.35 + ((s.expense / 1000) % 13) / 9)) / step) * step, [s.expense, step])
  const [g, setG] = useState(Math.round((max * 0.3) / step) * step)
  const [open, setOpen] = useState(false)
  const top = Math.max(g, s.expense)
  return <>
    <h2>Tebak dulu, habis berapa?</h2>
    <div className="pm-stage">
      <div className={`jars ${open ? 'open' : ''}`}>
        <div className="jar"><i style={{ height: `${(open ? g / top : g / max) * 100}%` }} /><span>Tebakan</span><b>{rs(g)}</b></div>
        <div className="jar real"><i style={{ height: open ? `${(s.expense / top) * 100}%` : '0%' }} /><span>Aslinya</span><b>{open ? <CountUp value={s.expense} format={rs} duration={1300} /> : '?'}</b></div>
      </div>
    </div>
    <div className="pm-panel">{!open ? <>
      <label className="pm-range"><b>{rp(g)}</b><input type="range" min="0" max={max} step={step} value={g} aria-label="Tebakan total belanja" onChange={(e) => setG(+e.target.value)} /></label>
      <button className="pm-go" onClick={() => { setOpen(true); play('drum'); setTimeout(() => { play('coin'); done() }, 1300) }}>Kunci tebakan</button>
    </> : <p className="pm-say">{guessLine(s, g, tone)}</p>}</div>
  </>
}

function Balon({ s, tone, done }) {
  const list = s.cats.slice(0, 5); const [pop, setPop] = useState([])
  const hit = (id) => { if (pop.includes(id)) return; play('pop'); buzz(15); setPop((p) => [...p, id]); if (pop.length + 1 === list.length) { play('coin'); done() } }
  const pos = [[50, 46], [21, 18], [79, 17], [22, 78], [78, 76]]
  return <>
    <h2>Letuskan balon belanjanya</h2>
    <div className="pm-stage balloons">
      {list.map((c, i) => { const size = 78 + Math.sqrt(c.value / list[0].value) * 62; const on = pop.includes(c.id); return (
        <button key={c.id} className={`balloon b${i} ${on ? 'popped' : ''}`} style={{ left: `${pos[i][0]}%`, top: `${pos[i][1]}%`, '--s': `${size}px`, animationDelay: `${-i * 0.7}s` }} onClick={() => hit(c.id)} aria-label={on ? `${c.name} ${rp(c.value)}` : `Balon ${i + 1}`}>
          {on ? <span className="tag"><b>{c.icon} {c.name}</b><strong>{rs(c.value)}</strong><small>{c.count} kali, {Math.round((c.value / s.expense) * 100)}%</small></span> : <span className="skin">{c.icon}</span>}
        </button>) })}
    </div>
    <div className="pm-panel">{pop.length === list.length ? <p className="pm-say">{balloonLine(s, tone)}</p> : <><p className="pm-say">Balon makin besar, belanjanya makin besar. {pop.length} dari {list.length} meletus.</p><button className="pm-link" onClick={() => { play('pop'); setPop(list.map((c) => c.id)); done() }}>Letuskan semua</button></>}</div>
  </>
}

function Coaster({ s, tone, done }) {
  const n = s.series.length; const [i, setI] = useState(0); const [auto, setAuto] = useState(true)
  const max = Math.max(...s.series.map((d) => d.value), 1)
  const X = (k) => 16 + (n > 1 ? (k / (n - 1)) * 328 : 164); const Y = (v) => 196 - (v / max) * 136
  useEffect(() => {
    if (!auto) return undefined
    if (reduced() || n < 2) { setI(s.peak); setAuto(false); done(); return undefined }
    const t = setInterval(() => setI((k) => { if (k >= n - 1) { clearInterval(t); setTimeout(() => { setI(s.peak); setAuto(false); play('coin'); done() }, 350); return k } return k + 1 }), Math.max(55, 2200 / n))
    return () => clearInterval(t)
  }, [auto]) // eslint-disable-line react-hooks/exhaustive-deps
  const pts = s.series.map((d, k) => `${X(k)},${Y(d.value)}`).join(' ')
  const d = s.series[i]; const prev = s.series[Math.max(0, i - 1)]; const nx = s.series[Math.min(n - 1, i + 1)]
  const tilt = Math.max(-38, Math.min(38, (Math.atan2(Y(nx.value) - Y(prev.value), X(Math.min(n - 1, i + 1)) - X(Math.max(0, i - 1)) || 1) * 180) / Math.PI))
  return <>
    <h2>Naik turunnya belanja kalian</h2>
    <div className="pm-stage coaster">
      <div className="ride-read"><small>{d.label}</small><b>{rp(d.value)}</b></div>
      <div className="ride"><svg viewBox="0 0 360 230" aria-hidden="true">
        {s.series.map((v, k) => <line key={k} x1={X(k)} x2={X(k)} y1={Y(v.value)} y2="214" className="post" />)}
        <polyline points={pts} className="track under" /><polyline points={pts} className="track" />
        <line x1="0" x2="360" y1="214" y2="214" className="ground" />
        <circle cx={X(s.peak)} cy={Y(max)} r="7" className={`peak ${auto ? '' : 'on'}`} />
      </svg><div className="cart" style={{ left: `${(X(i) / 360) * 100}%`, top: `${(Y(d.value) / 230) * 100}%`, transform: `translate(-50%, -100%) rotate(${tilt}deg)` }}><span><Sprite id="piggy" size={24} /><Sprite id="cow" size={24} /></span><i /></div></div>
      <input type="range" min="0" max={n - 1} value={i} aria-label="Geser kereta" onChange={(e) => { setAuto(false); setI(+e.target.value); done() }} />
    </div>
    <div className="pm-panel"><p className="pm-say">{auto ? 'Pegangan yang erat!' : `${rideLine(s, tone)} Geser keretanya untuk lihat hari lain.`.replace('hari lain', s.mode === 'month' ? 'hari lain' : 'bulan lain')}</p></div>
  </>
}

function Tarik({ s, tone, done }) {
  const [pick, setPick] = useState(null); const [end, setEnd] = useState(false)
  const [a, b] = s.people; const share = a.value / (a.value + b.value || 1)
  const go = (id) => { setPick(id); play('drum'); setTimeout(() => { setEnd(true); play('coin'); buzz(30); done() }, reduced() ? 50 : 1500) }
  return <>
    <h2>Siapa yang belanja lebih banyak?</h2>
    <div className={`pm-stage tug ${pick && !end ? 'pull' : ''}`} style={{ '--x': end ? `${(0.5 - share) * 34}%` : '0%' }}>
      <div className="tug-row"><Sprite id="piggy" size={92} face={false} /><span className="rope"><i /></span><Sprite id="cow" size={92} face={false} /></div>
      <div className="tug-mid" />
      {end && <div className="tug-score"><span><b><CountUp value={a.value} format={rs} /></b>Bunny</span><span><b><CountUp value={b.value} format={rs} /></b>Cow</span></div>}
    </div>
    <div className="pm-panel">{!pick ? <div className="pm-two">{s.people.map((p) => <button key={p.id} className="pm-go" onClick={() => go(p.id)}>{p.name}</button>)}</div> : <p className="pm-say">{end ? tugLine(s, pick, tone) : 'Tarik… tarik…'}</p>}</div>
  </>
}

function Capit({ s, tone, done }) {
  const [st, setSt] = useState('idle')
  const drop = () => { setSt('down'); play('drum'); const f = reduced() ? 0.05 : 1; setTimeout(() => { setSt('up'); play('hop') }, 950 * f); setTimeout(() => { setSt('open'); play('coin'); buzz(30); done() }, 2100 * f) }
  return <>
    <h2>Capit belanja terbesar kalian</h2>
    <div className="pm-stage">
      {st !== 'open' ? <div className={`claw-box ${st}`}>
        <div className="claw"><i className="cable" /><i className="grip l" /><i className="grip r" /><span className="cap prize" /></div>
        <div className="caps">{Array.from({ length: 13 }, (_, i) => <span key={i} className={`cap c${i % 4}`} />)}</div>
      </div> : <div className="prize-card"><small>{formatDateID(s.big.date)}</small><span className="prize-ico">{s.big.cat?.icon || '✨'}</span><b>{s.big.note || s.big.cat?.name || 'Belanja'}</b><strong><CountUp value={Number(s.big.amount)} format={rp} /></strong><small>{s.big.cat?.name || 'Tanpa kategori'}, oleh {s.people.find((p) => p.id === s.big.person)?.name || 'kalian'}</small></div>}
    </div>
    <div className="pm-panel">{st === 'idle' ? <button className="pm-go" onClick={drop}>Turunkan capit</button> : <p className="pm-say">{st === 'open' ? clawLine(s, tone) : 'Pelan-pelan…'}</p>}</div>
  </>
}

function Palu({ s, tone, done }) {
  const [hit, setHit] = useState(false); const [end, setEnd] = useState(false)
  const h = Math.min(1, s.saveRate / 30); const level = LEVELS.find(([m]) => s.saveRate >= m)[1]
  const go = () => { setHit(true); play('pop'); buzz(40); setTimeout(() => { setEnd(true); play(s.saveRate >= 20 ? 'bell' : 'hop'); done() }, reduced() ? 50 : 1150) }
  return <>
    <h2>Seberapa kuat nabungnya?</h2>
    <div className="pm-stage power">
      <div className="tower"><span className={`bell ${end && s.saveRate >= 20 ? 'ring' : ''}`}><Icon name="bell" size={34} /></span>
        <div className="pole">{[30, 20, 10].map((m) => <span key={m} style={{ bottom: `${(m / 30) * 100}%` }}>{m}%</span>)}<i className="fill" style={{ height: hit ? `${h * 100}%` : 0 }} /><i className="puck" style={{ bottom: hit ? `${h * 100}%` : 0 }} /></div><div className="pad" /></div>
      <div className="power-side"><Sprite id="cow" size={86} face={false} className={hit ? 'smash' : ''} />{end && <><b><CountUp value={Math.round(s.saveRate)} format={(v) => `${v}%`} /></b><span>{level}</span></>}</div>
    </div>
    <div className="pm-panel">{!hit ? <button className="pm-go" onClick={go}>Pukul palunya</button> : <p className="pm-say">{end ? powerLine(s, tone) : 'Naik… naik…'}</p>}</div>
  </>
}

function Foto({ s, again, onClose }) {
  const [n, setN] = useState(reduced() ? 0 : 3); const [money, setMoney] = useState(false); const [msg, setMsg] = useState(''); const cv = useRef(null)
  useEffect(() => { if (n <= 0) return undefined; play('tap'); const t = setTimeout(() => { if (n === 1) { play('coin'); buzz(30) } setN(n - 1) }, 650); return () => clearTimeout(t) }, [n])
  useEffect(() => { if (n === 0 && cv.current) drawStrip(cv.current, s, money) }, [n, money, s])
  const share = async () => {
    if (DEMO) { setMsg('Menyimpan gambar jalan di aplikasi asli, belum di versi coba ini.'); return }
    const blob = await new Promise((r) => cv.current.toBlob(r, 'image/png')); const file = new File([blob], `bunny-cow-${s.label.replace(/\s+/g, '-').toLowerCase()}.png`, { type: 'image/png' })
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return } } catch (e) { if (e.name === 'AbortError') return }
    const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); setMsg('Gambar disimpan.')
  }
  return <>
    <h2>{n ? 'Senyum dulu!' : 'Oleh-oleh dari Pasar Malam'}</h2>
    <div className="pm-stage photo">{n ? <div className="booth"><span key={n}>{n}</span><div><Sprite id="piggy" size={96} face={false} /><Sprite id="cow" size={96} face={false} /></div></div> : <canvas ref={cv} role="img" aria-label={`${s.persona[0]}. ${s.persona[1]}`} />}</div>
    {!n && <div className="pm-panel">
      <label className="switch"><span><b>Tampilkan nominal</b><small>Mati berarti rupiahnya tidak ikut di gambar</small></span><input type="checkbox" checked={money} onChange={(e) => setMoney(e.target.checked)} /><i /></label>
      <button className="pm-go" onClick={share}>Bagikan atau simpan</button>{msg && <p className="pm-say" role="status">{msg}</p>}
      <div className="pm-two"><button className="pm-link" onClick={again}>Main lagi</button><button className="pm-link" onClick={onClose}>Selesai</button></div>
    </div>}
  </>
}

const ALL = [['Loket', Loket], ['Stan tebak', Tebak], ['Stan balon', Balon], ['Kereta luncur', Coaster], ['Tarik tambang', Tarik], ['Mesin capit', Capit], ['Adu palu', Palu], ['Foto box', Foto]]

export default function PasarMalam({ data, onClose }) {
  const STALLS = isSolo() ? ALL.filter((x) => x[1] !== Tarik) : ALL
  const now = new Date()
  const [cfg, setCfg] = useState({ mode: 'month', year: now.getFullYear(), month: now.getMonth() })
  const [tone, setTone] = useState('manis'); const [i, setI] = useState(0); const [ok, setOk] = useState({}); const [wipe, setWipe] = useState(0)
  const s = useMemo(() => wrappedStats(data, cfg), [data.transactions, data.categories, cfg]) // eslint-disable-line react-hooks/exhaustive-deps
  const busy = useRef(false)
  const go = (k) => { if (k < 0 || k >= STALLS.length || busy.current || (k > 0 && !s.expense)) return; if (reduced()) { setI(k); return } busy.current = true; setWipe((w) => w + 1); play('wipe'); setTimeout(() => setI(k), 330); setTimeout(() => { busy.current = false }, 700) }
  useEffect(() => { const key = (e) => { if (e.key === 'Escape') onClose(); if (e.target.type === 'range') return; if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1) }; window.addEventListener('keydown', key); document.body.style.overflow = 'hidden'; return () => { window.removeEventListener('keydown', key); document.body.style.overflow = '' } })
  const [name, Stall] = STALLS[i]
  return (
    <div className={`pm s${ALL.indexOf(STALLS[i])}`} role="dialog" aria-label="Pasar Malam Wrapped">
      <div className="pm-in">
        <header><div className="pm-bulbs" aria-label={`Stan ${i + 1} dari ${STALLS.length}`}>{STALLS.map((x, k) => <i key={x[0]} className={k <= i ? 'on' : ''} />)}</div><div className="pm-top"><span>{name}</span><button onClick={onClose} aria-label="Tutup"><Icon name="close" size={22} /></button></div></header>
        <section key={`${i}-${cfg.mode}`}><Stall data={data} cfg={cfg} setCfg={setCfg} tone={tone} setTone={setTone} s={s} next={() => go(i + 1)} done={() => setOk((o) => ({ ...o, [i]: true }))} again={() => { setOk({}); go(0) }} onClose={onClose} /></section>
        {i > 0 && <footer><button onClick={() => go(i - 1)} aria-label="Stan sebelumnya"><Icon name="left" size={24} /></button><span>{i + 1} / {STALLS.length}</span>{i < STALLS.length - 1 ? <button className={ok[i] ? 'ready' : ''} onClick={() => go(i + 1)} aria-label="Stan berikutnya">{ok[i] && 'Lanjut'}<Icon name="right" size={24} /></button> : <span className="gap" />}</footer>}
      </div>
      {wipe > 0 && <div key={wipe} className="awning" aria-hidden="true" />}
    </div>
  )
}
