import { useMemo, useRef, useState } from 'react'
import Icon from './Icon'
import { isSolo } from '../config/people'
import Sprite from '../world/Sprite'
import { guessJar, habits, planOf, RECIPES, share } from '../lib/plan'
import { formatRupiah, formatRupiahShort, MONTH_NAMES } from '../lib/format'
import { isoOf } from '../lib/chatParser'
import { buzz, celebrate, play } from '../lib/sound'

const STEPS = [['income', 'arrowDown', 'Gaji'], ['sort', 'users', 'Pilah'], ['split', 'coins', 'Bagi'], ['goal', 'goal', 'Tujuan'], ['bill', 'receipt', 'Nota']]
const DREAMS = [['Dana darurat', '🛟'], ['Liburan', '✈️'], ['Rumah', '🏠'], ['Kendaraan', '🚗']]
const TONE = { need: 'var(--alloc)', want: 'var(--expense)', save: 'var(--income)' }
const digits = (s) => Number(String(s).replace(/\D/g, ''))
const idr = (n) => (n ? Number(n).toLocaleString('id-ID') : '')

// Bunny dan Cow jadi pembatas yang bisa digeser.
function SplitBar({ r, set }) {
  const bar = useRef(null)
  const move = (who, pct) => {
    const p = Math.round(pct / 5) * 5
    const n = who === 'a' ? { need: Math.max(5, Math.min(r.need + r.want - 5, p)) } : { need: r.need }
    const cut = who === 'a' ? r.need + r.want : Math.max(r.need + 5, Math.min(100, p))
    const next = { need: n.need, want: cut - n.need, save: 100 - cut }
    if (next.need !== r.need || next.want !== r.want) { set(next); buzz(6); play('tap') }
  }
  const drag = (who) => (e) => { e.preventDefault(); const el = e.currentTarget; el.setPointerCapture(e.pointerId); const on = (ev) => { const b = bar.current.getBoundingClientRect(); move(who, ((ev.clientX - b.left) / b.width) * 100) }; const off = () => { el.removeEventListener('pointermove', on); el.removeEventListener('pointerup', off); el.removeEventListener('pointercancel', off) }; el.addEventListener('pointermove', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off) }
  const key = (who, at) => (e) => { const d = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (d) { e.preventDefault(); move(who, at + d) } }
  const knob = (who, id, at, label) => <button type="button" role="slider" aria-label={label} aria-valuenow={at} aria-valuemin={0} aria-valuemax={100} className="fence" style={{ left: `${at}%` }} onPointerDown={drag(who)} onKeyDown={key(who, at)}><Sprite id={id} size={42} face={false} /><i /></button>
  return (
    <div className="split-bar" ref={bar}>
      {['need', 'want', 'save'].map((k) => <span key={k} style={{ width: `${r[k]}%`, background: TONE[k] }}>{r[k] >= 10 && `${r[k]}%`}</span>)}
      {knob('a', 'piggy', r.need, 'Batas Kebutuhan dan Keinginan')}{knob('b', 'cow', r.need + r.want, 'Batas Keinginan dan Tabungan')}
    </div>
  )
}

export default function Racik({ data, onClose, onDone }) {
  const plan = useMemo(() => planOf(data), []) // eslint-disable-line react-hooks/exhaustive-deps
  const h = useMemo(() => habits(data), []) // eslint-disable-line react-hooks/exhaustive-deps
  const cats = data.categories.filter((c) => c.type === 'expense' && !c.is_allocation)
  const [step, setStep] = useState(0)
  const [income, setIncome] = useState(Math.round(plan.income || h.thisMonth || h.income || 0))
  const [jar, setJar] = useState(() => Object.fromEntries(cats.map((c) => [c.id, guessJar(c)])))
  const [r, setR] = useState({ need: plan.need, want: plan.want, save: plan.save })
  const live = data.goals.filter((g) => Number(g.current_amount) < Number(g.target_amount))
  const [goal, setGoal] = useState(live[0]?.id || 'new'); const [dream, setDream] = useState(0); const [target, setTarget] = useState(0)
  const [off, setOff] = useState(() => Object.fromEntries(cats.filter((c) => !h.cat[c.id] && !Number(c.budget_amount) && !data.bills.some((b) => b.category_id === c.id)).map((c) => [c.id, true])))
  const [locked, setLocked] = useState({})
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const body = useRef(null)
  const go = (n) => { setStep(n); play('hop'); body.current?.scrollTo(0, 0) }

  const money = (k) => Math.round((income * r[k]) / 100)
  const usual = (k) => cats.filter((c) => jar[c.id] === k).reduce((s, c) => s + (h.cat[c.id] || 0), 0)
  const fixed = {}; for (const b of data.bills.filter((x) => x.type === 'expense' && x.active !== false)) fixed[b.category_id] = (fixed[b.category_id] || 0) + Number(b.amount)
  const group = (k) => cats.filter((c) => jar[c.id] === k)
  const amounts = Object.assign({}, ...['need', 'want'].map((k) => share(money(k), group(k).filter((c) => !off[c.id]), { habit: h.cat, fixed, locked })))
  const used = (k) => group(k).filter((c) => !off[c.id]).reduce((s, c) => s + (amounts[c.id] || 0), 0)
  const rest = income - used('need') - used('want') - money('save')

  const g = live.find((x) => x.id === goal)
  const aim = g ? Number(g.target_amount) - Number(g.current_amount) : goal === 'new' ? target || (dream === 0 ? money('need') * 6 : 0) : 0
  const S = money('save'); const months = aim && S ? Math.ceil(aim / S) : 0
  const arrive = new Date(); arrive.setMonth(arrive.getMonth() + months)
  const pull = (m) => { // tarik lebih cepat = porsi tabungan naik, diambil dari Keinginan
    const need = Math.min(r.save + r.want - 5, Math.max(5, Math.ceil((aim / m / income) * 20) * 5)); if (need !== r.save) { setR({ need: r.need, want: 100 - r.need - need, save: need }); buzz(6) }
  }
  const save = async (only) => {
    setBusy(true); setErr('')
    try {
      const rows = only ? [] : cats.map((c) => ({ id: c.id, budget_amount: off[c.id] ? null : amounts[c.id] || null, ...(data.v4 ? { jar: jar[c.id] } : {}) })).filter((x) => { const c = cats.find((y) => y.id === x.id); return (Number(c.budget_amount) || null) !== x.budget_amount || (x.jar && c.jar !== x.jar) })
      const due = new Date(arrive.getFullYear(), arrive.getMonth() + 1, 0)
      const fresh = !only && goal === 'new' && aim > 0 && months > 0 ? { name: DREAMS[dream][0], icon: DREAMS[dream][1], color: '#B34A76', target_amount: aim, target_date: isoOf(due), starting_amount: 0, current_amount: 0 } : null
      await data.applyPlan(rows, { ...r, income }, fresh)
      celebrate(); onDone(only ? 'Pembagian tersimpan' : 'Budget terpasang')
    } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) }
  }
  const next = ['Lanjut pilah', 'Lanjut bagi', 'Lanjut tujuan', 'Lihat nota'][step]
  const n = cats.filter((c) => !off[c.id]).length

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet racik" role="dialog" aria-label="Racik budget" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head"><h3>Racik budget</h3><button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="close" /></button></div>
        <ol className="rail">{STEPS.map(([id, icon, label], i) => <li key={id} className={i < step ? 'done' : i === step ? 'now' : ''}><button type="button" disabled={i > step || !income} aria-current={i === step ? 'step' : undefined} aria-label={label} onClick={() => go(i)}><Icon name={i < step ? 'check' : icon} size={18} />{i === step && label}</button></li>)}</ol>
        <div className="racik-body" ref={body} key={step}>
          {step === 0 && <>
            <h2>Uang masuk sebulan?</h2><p className="muted">{isSolo() ? '' : 'Gabungan Bunny dan Cow. '}{h.thisMonth ? 'Diambil dari catatan bulan ini.' : h.income ? 'Diambil dari rata-rata catatan kalian.' : 'Isi perkiraannya saja.'}</p>
            <label className="big-input num">Rp<input inputMode="numeric" aria-label="Uang masuk sebulan" value={idr(income)} placeholder="0" onChange={(e) => setIncome(digits(e.target.value))} /></label>
            <div className="chips wrap">{[...new Set([h.thisMonth, h.income].map((x) => Math.round(x)).filter(Boolean))].map((x) => <button key={x} className={income === x ? 'active' : ''} onClick={() => setIncome(x)}>{x === Math.round(h.thisMonth) ? 'Bulan ini' : 'Rata-rata'} {formatRupiahShort(x)}</button>)}</div>
          </>}
          {step === 1 && <>
            <h2>Mana yang wajib?</h2><p className="muted">Ketuk kategori untuk memindahkannya ke sebelah.</p>
            <div className="sorter">{['need', 'want'].map((k) => (
              <div key={k} style={{ '--c': TONE[k] }}><header><b>{k === 'need' ? 'Kebutuhan' : 'Keinginan'}</b><small>{h.months ? `biasanya ${formatRupiahShort(usual(k))}` : `${group(k).length} kategori`}</small></header>
                {group(k).map((c) => <button key={c.id} type="button" onClick={() => { setJar({ ...jar, [c.id]: k === 'need' ? 'want' : 'need' }); play('hop') }}><span>{c.icon}</span>{c.name}<Icon name={k === 'need' ? 'right' : 'left'} size={16} /></button>)}
                {!group(k).length && <small>Kosong</small>}</div>
            ))}</div>
            <p className="jar-note">Tabungan dan investasi punya kantong sendiri, jadi tidak ada di sini.</p>
          </>}
          {step === 2 && <>
            <h2>Geser Bunny dan Cow</h2><p className="muted">Mereka menjaga batas tiap kantong dari {formatRupiah(income)}.</p>
            <SplitBar r={r} set={setR} />
            {['need', 'want', 'save'].map((k) => { const u = k === 'save' ? null : usual(k); const short = u !== null && h.months && u > money(k); return (
              <div key={k} className="split-line"><i style={{ background: TONE[k] }} /><span><b>{{ need: 'Kebutuhan', want: 'Keinginan', save: 'Tabungan' }[k]}</b>{u !== null && h.months > 0 && <small className={short ? 'neg' : ''}>{short ? `Kurang ${formatRupiahShort(u - money(k))} dari biasanya` : `Biasanya ${formatRupiahShort(u)}, cukup`}</small>}</span><b className="num">{formatRupiah(money(k))}</b></div>) })}
            <div className="recipes">{RECIPES.map((x) => <button key={x.id} type="button" aria-pressed={r.need === x.need && r.want === x.want} className={r.need === x.need && r.want === x.want ? 'active' : ''} onClick={() => setR({ need: x.need, want: x.want, save: 100 - x.need - x.want })}><b>{x.name}</b><em>{x.need}/{x.want}/{100 - x.need - x.want}</em><small>{x.desc}</small></button>)}</div>
          </>}
          {step === 3 && <>
            <h2>Tabungannya buat apa?</h2><p className="muted">{S ? `Ada ${formatRupiah(S)} tiap bulan.` : 'Porsi tabungannya masih nol. Geser Cow dulu di langkah Bagi.'}</p>
            <div className="chips wrap">{live.map((x) => <button key={x.id} className={goal === x.id ? 'active' : ''} onClick={() => setGoal(x.id)}>{x.icon} {x.name}</button>)}<button className={goal === 'new' ? 'active' : ''} onClick={() => setGoal('new')}><Icon name="plus" size={16} />Goal baru</button><button className={goal === 'none' ? 'active' : ''} onClick={() => setGoal('none')}>Belum tahu</button></div>
            {goal === 'new' && <><div className="chips wrap">{DREAMS.map(([x, i], k) => <button key={x} className={dream === k ? 'active' : ''} onClick={() => { setDream(k); setTarget(0) }}>{i} {x}</button>)}</div>
              <div className="field"><label htmlFor="rt">Butuh berapa (Rp)</label><input id="rt" inputMode="numeric" value={idr(aim)} placeholder="0" onChange={(e) => setTarget(digits(e.target.value))} />{dream === 0 && !target && <small>Enam kali jatah Kebutuhan sebulan.</small>}</div></>}
            {aim > 0 && S > 0 && <div className="flag-box"><small>Sampai di</small><b className="big">{MONTH_NAMES[arrive.getMonth()]} {arrive.getFullYear()}</b><small>{months} bulan lagi</small>
              <input type="range" aria-label="Berapa bulan" min={Math.max(1, Math.ceil(aim / ((income * (r.save + r.want - 5)) / 100)))} max={Math.max(12, Math.ceil(aim / (income * 0.05)))} value={months} onChange={(e) => pull(+e.target.value)} />
              <small>Geser ke kiri supaya lebih cepat. Tabungan naik, Keinginan turun ({r.want}%).</small></div>}
          </>}
          {step === 4 && <>
            <h2>Nota budget</h2><p className="muted">Ketuk angka untuk mengubah, yang lain menyesuaikan. Hapus centang kalau tidak perlu dibatasi.</p>
            <div className="nota">
              <header><Sprite id="piggy" size={30} /><Sprite id="cow" size={30} /><b>TOKO BUNNY &amp; COW</b><small>{r.need}/{r.want}/{r.save}</small></header>
              <div className="nota-row"><b>Uang masuk</b><b className="num">{formatRupiah(income)}</b></div>
              {['need', 'want'].map((k) => <section key={k} style={{ '--c': TONE[k] }}><div className="nota-head"><span>{k === 'need' ? 'Kebutuhan' : 'Keinginan'} {r[k]}%</span><span className="num">{formatRupiah(money(k))}</span></div>
                {group(k).map((c) => <div key={c.id} className={`nota-row ${off[c.id] ? 'off' : ''}`}><button type="button" className="tick" role="checkbox" aria-checked={!off[c.id]} aria-label={`Batasi ${c.name}`} onClick={() => { setOff({ ...off, [c.id]: !off[c.id] }); const l = { ...locked }; delete l[c.id]; setLocked(l) }}><Icon name={off[c.id] ? 'plus' : 'check'} size={14} /></button><span>{c.icon} {c.name}<small>{Number(c.budget_amount) ? `sekarang ${formatRupiahShort(c.budget_amount)}` : h.cat[c.id] ? `biasanya ${formatRupiahShort(h.cat[c.id])}` : 'belum ada riwayat'}</small></span>
                  {off[c.id] ? <small>Bebas</small> : <input inputMode="numeric" aria-label={`Budget ${c.name}`} value={idr(amounts[c.id])} onChange={(e) => setLocked({ ...locked, [c.id]: digits(e.target.value) })} />}</div>)}</section>)}
              <section style={{ '--c': TONE.save }}><div className="nota-head"><span>Tabungan {r.save}%</span><span className="num">{formatRupiah(S)}</span></div>{goal !== 'none' && (g || aim > 0) && <div className="nota-row"><span>{g ? `${g.icon} ${g.name}` : `${DREAMS[dream][1]} ${DREAMS[dream][0]} (goal baru)`}</span><small>{months} bulan</small></div>}</section>
              <div className="nota-total"><span>{rest < 0 ? 'Kelebihan' : 'Belum dibagi'}</span><b className={`num ${rest < 0 ? 'neg' : ''}`}>{formatRupiah(Math.abs(rest))}</b>{Math.abs(rest) < 100 && <em>PAS!</em>}</div>
            </div>
          </>}
          {err && <p className="form-err">{err}</p>}
        </div>
        <div className="racik-foot"><div className="btn-row">{step > 0 && <button className="btn btn-ghost back" onClick={() => go(step - 1)} aria-label="Kembali"><Icon name="left" /></button>}
          {step < 4 ? <button className="btn btn-primary" disabled={!income} onClick={() => go(step + 1)}>{next}<Icon name="right" size={18} /></button> : <button className="btn btn-primary" disabled={busy || rest < -100} onClick={() => save(false)}>{busy ? 'Memasang…' : `Pasang ${n} budget`}</button>}</div>
          {step === 4 && <button className="link" disabled={busy} onClick={() => save(true)}>Simpan pembagiannya saja</button>}</div>
      </div>
    </div>
  )
}
