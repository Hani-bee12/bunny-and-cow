import { useMemo, useState } from 'react'
import AssetGoals from './AssetGoals'
import Tagihan from './Tagihan'
import Icon, { Head } from './Icon'
import { formatRupiah, formatRupiahShort, MONTH_NAMES } from '../lib/format'
import {
  JARS, jarOf, monthClock, spendByCategory, categoryHistory, monthIncome,
  budgetState, STATE_LABEL, STATE_COLOR,
} from '../lib/budget'

function Ring({ pct, color, icon, size = 64 }) {
  const stroke = 7
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(pct, 1))
  return (
    <div className="rc-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--page2)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={`${c * p} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray 0.6s ease' }}
        />
      </svg>
      <span className="rc-ring-icon">{icon}</span>
    </div>
  )
}

function ProgressWithToday({ pct, color, clock, label = 'Hari ini' }) {
  const p = Math.max(0, Math.min(pct, 1)) * 100
  const t = clock.progress * 100
  return (
    <div className="pwt">
      <div className="pwt-track">
        <div className="pwt-fill" style={{ width: `${p}%`, background: color }} />
        {clock.isCurrent && (
          <div className="pwt-today" style={{ left: `${t}%` }}>
            <span>{label}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function History6({ data }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="h6">
      {data.map((d, i) => (
        <div key={i} className="h6-col">
          <div className="h6-val">{d.value ? formatRupiahShort(d.value) : '-'}</div>
          <div className="h6-bar-wrap">
            <div className={`h6-bar ${i === data.length - 1 ? 'cur' : ''}`} style={{ height: `${Math.max((d.value / max) * 100, d.value ? 6 : 2)}%` }} />
          </div>
          <div className="h6-lab">{MONTH_NAMES[d.month].slice(0, 3)}</div>
        </div>
      ))}
    </div>
  )
}

export default function Rencana({ data, part, setPart, transactions, categories, startingBalances, goals, year, month, actions, goalActions }) {
  const clock = useMemo(() => monthClock(year, month), [year, month])
  const spend = useMemo(() => spendByCategory(transactions, year, month), [transactions, year, month])
  const income = useMemo(() => monthIncome(transactions, year, month), [transactions, year, month])
  const [openJar, setOpenJar] = useState(null)
  const [openHist, setOpenHist] = useState({})
  const [editing, setEditing] = useState(null)
  const [editVal, setEditVal] = useState('')
  const [showUnset, setShowUnset] = useState(false)

  const expenseCats = useMemo(() => categories.filter((c) => c.type === 'expense'), [categories])
  const budgeted = expenseCats.filter((c) => !c.is_allocation && Number(c.budget_amount) > 0)
  const unset = expenseCats.filter((c) => !c.is_allocation && !(Number(c.budget_amount) > 0))

  // Kantong 50/30/20 dari pemasukan bulan ini
  const jars = useMemo(() => JARS.map((j) => {
    const cats = expenseCats.filter((c) => jarOf(c) === j.id)
    const spent = cats.reduce((s, c) => s + (spend[c.id] || 0), 0)
    const target = income * (j.pct / 100)
    const remaining = target - spent
    const perDay = clock.daysLeft > 0 ? Math.max(remaining, 0) / clock.daysLeft : 0
    return { ...j, cats, spent, target, remaining, perDay }
  }), [expenseCats, spend, income, clock.daysLeft])

  // Budget terpakai (kategori ber-budget)
  const overall = useMemo(() => {
    const limit = budgeted.reduce((s, c) => s + Number(c.budget_amount), 0)
    const spent = budgeted.reduce((s, c) => s + (spend[c.id] || 0), 0)
    return { limit, spent, pct: limit ? spent / limit : 0 }
  }, [budgeted, spend])

  const overallState = budgetState(overall.spent, overall.limit)
  const mood = {
    none: 'Atur budget per kategori dulu ya, Bunny & Cow',
    safe: overall.pct <= clock.progress + 0.02 ? 'Aman! Bunny & Cow hemat banget bulan ini' : 'Masih aman, tapi lajunya lebih cepat dari kalender',
    near: 'Hampir habis nih, Bunny & Cow, rem dikit ya',
    over: 'Over budget! Bunny & Cow, dompetnya nangis',
  }[overallState]

  const saveBudget = async (cat) => {
    const n = Number(editVal)
    await actions.updateCategory(cat.id, { budget_amount: n > 0 ? n : null })
    setEditing(null)
  }

  const renderEditor = (cat) => (
    <div className="rc-edit">
      <input type="number" inputMode="numeric" autoFocus value={editVal} placeholder="Budget per bulan (Rp)" onChange={(e) => setEditVal(e.target.value)} />
      <button aria-label="Simpan" onClick={() => saveBudget(cat)}><Icon name="check" size={20} /></button>
      <button aria-label="Batal" onClick={() => setEditing(null)}><Icon name="close" size={20} /></button>
    </div>
  )

  const jarTag = (cat) => JARS.find((j) => j.id === jarOf(cat))

  return (
    <div>
      <div className="chips">
        <button className={part === 'budget' ? 'active' : ''} onClick={() => setPart('budget')}><Icon name="target" size={18} />Budget</button>
        <button className={part === 'bills' ? 'active' : ''} onClick={() => setPart('bills')}><Icon name="repeat" size={18} />Jadwal rutin</button>
        <button className={part === 'goals' ? 'active' : ''} onClick={() => setPart('goals')}><Icon name="goal" size={18} />Goals</button>
      </div>
      {part === 'bills' && <Tagihan data={data} year={year} month={month} />}
      {part === 'budget' && <>
      <div className="hero-card">
        <div className="health-top">
          <div>
            <div className="health-label">Budget terpakai</div>
            <div className="health-pct num">{Math.round(overall.pct * 100)}%</div>
          </div>
          <div className="health-right num">
            <div>{formatRupiah(overall.spent)}</div>
            <div className="health-of">dari {formatRupiah(overall.limit)}</div>
          </div>
        </div>
        <div className="pwt dark">
          <div className="pwt-track">
            <div className="pwt-fill" style={{ width: `${Math.min(overall.pct, 1) * 100}%`, background: overallState === 'over' ? 'var(--expense)' : overallState === 'near' ? 'var(--warn)' : 'var(--primary)' }} />
            {clock.isCurrent && <div className="pwt-today" style={{ left: `${clock.progress * 100}%` }}><span>Hari ini</span></div>}
          </div>
        </div>
        <div className="health-foot">
          <span>Bulan berjalan {Math.round(clock.progress * 100)}%</span>
          <span>{clock.isCurrent ? `${clock.daysLeft} hari lagi` : ''}</span>
        </div>
        <div className="health-mood">{mood}</div>
      </div>

      <Head icon="coins" side={<span className="hint">50 / 30 / 20</span>}>Kantong bulan ini</Head>

      {income <= 0 ? (
        <div className="card"><div className="empty-state">
          <p>Belum ada pemasukan di {MONTH_NAMES[month]}. Catat pemasukan dulu supaya kantong 50/30/20 bisa dihitung.</p></div></div>
      ) : (
        <div className="jar-list">
          {jars.map((j) => {
            const state = j.id === 'save' ? 'safe' : budgetState(j.spent, j.target)
            const pct = j.target ? j.spent / j.target : 0
            const open = openJar === j.id
            return (
              <div key={j.id} role="button" tabIndex={0} aria-expanded={open} className={`jar-card ${j.id} ${open ? 'open' : ''}`} onClick={() => setOpenJar(open ? null : j.id)} onKeyDown={(e) => e.key === 'Enter' && setOpenJar(open ? null : j.id)}>
                <div className="jar-head">
                  <span className="jar-ico" style={{ background: j.soft }}>{j.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="jar-title">{j.label} <span className="jar-pct" style={{ color: j.color }}>{j.pct}%</span></div>
                    <div className="jar-sub num">{formatRupiah(j.spent)} <span>dari {formatRupiah(j.target)}</span></div>
                  </div>
                  <span className="rc-badge" style={{ background: `color-mix(in srgb, ${STATE_COLOR[state]} 18%, var(--surface))`, color: STATE_COLOR[state] }}>
                    {j.id === 'save' ? (pct >= 1 ? 'Tercapai' : 'Menabung') : STATE_LABEL[state]}
                  </span>
                </div>
                <ProgressWithToday pct={pct} color={j.id === 'save' ? j.color : STATE_COLOR[state]} clock={clock} label={j.id === 'save' ? 'Target' : 'Aman'} />
                <div className="jar-foot">
                  {j.id === 'save' ? (
                    <span>{j.remaining > 0 ? `Kurang ${formatRupiah(j.remaining)} lagi dari target` : `Lebih ${formatRupiah(-j.remaining)} dari target`}</span>
                  ) : j.remaining >= 0 ? (
                    <span><b className="num">{formatRupiah(Math.round(j.perDay))}</b>/hari{clock.isCurrent ? ` · ${clock.daysLeft} hari lagi` : ''}</span>
                  ) : (
                    <span style={{ color: STATE_COLOR.over }}>Lewat {formatRupiah(-j.remaining)} dari jatah</span>
                  )}
                  <span className="jar-tap"><Icon name={open ? 'up' : 'down'} size={18} /></span>
                </div>
                {open && (
                  <div className="jar-cats" onClick={(e) => e.stopPropagation()}>
                    {j.cats.filter((c) => spend[c.id]).sort((a, b) => spend[b.id] - spend[a.id]).map((c) => (
                      <div key={c.id} className="jar-cat-row">
                        <span>{c.icon} {c.name}</span>
                        <b className="num">{formatRupiah(spend[c.id])}</b>
                      </div>
                    ))}
                    {j.cats.every((c) => !spend[c.id]) && <div className="jar-cat-row" style={{ color: 'var(--ink3)' }}>Belum ada transaksi</div>}
                  </div>
                )}
              </div>
            )
          })}
          <div className="jar-note">Kantong dihitung dari pemasukan {MONTH_NAMES[month]} ({formatRupiah(income)}). Kebutuhan = Kebutuhan Pokok, Transportasi, Kesehatan, Cicilan, Tagihan, Pendidikan; Tabungan = kategori Alokasi; sisanya Keinginan.</div>
        </div>
      )}

      {/* ---------- Budget per kategori ---------- */}
      <Head icon="target" side={<span className="hint">{budgeted.length} aktif</span>}>Budget per kategori</Head>

      {budgeted.length === 0 && (
        <div className="card"><div className="empty-state">
          <p>Belum ada kategori yang punya budget. Atur dari daftar di bawah.</p></div></div>
      )}

      {budgeted.map((cat) => {
        const limit = Number(cat.budget_amount)
        const spent = spend[cat.id] || 0
        const remaining = limit - spent
        const state = budgetState(spent, limit)
        const color = STATE_COLOR[state]
        const jar = jarTag(cat)
        const perDay = clock.daysLeft > 0 ? Math.max(remaining, 0) / clock.daysLeft : 0
        const showH = !!openHist[cat.id]
        return (
          <div key={cat.id} className="rc-card">
            <div className="rc-top">
              <Ring pct={spent / limit} color={color} icon={cat.icon} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="rc-name">{cat.name}</div>
                <div className="rc-tags">
                  <span className="rc-badge" style={{ background: `color-mix(in srgb, ${color} 18%, var(--surface))`, color }}>{STATE_LABEL[state]}</span>
                  <span className="rc-jar" style={{ background: jar.soft, color: jar.color }}>{jar.label.toUpperCase()}</span>
                </div>
              </div>
              <button className="icon-btn" onClick={() => { setEditing(cat.id); setEditVal(String(limit)) }} aria-label="Ubah budget"><Icon name="pencil" size={18} /></button>
            </div>

            {editing === cat.id && renderEditor(cat)}

            <div className="rc-stats">
              <div><span>Terpakai</span><b className="num">{formatRupiah(spent)}</b></div>
              <div><span>Limit</span><b className="num">{formatRupiah(limit)}</b></div>
              <div><span>{remaining >= 0 ? 'Sisa' : 'Lewat'}</span><b className="num" style={{ color: remaining >= 0 ? 'var(--ink)' : STATE_COLOR.over }}>{formatRupiah(Math.abs(remaining))}</b></div>
            </div>

            <div className="rc-mp-label"><span>Terpakai vs jalannya bulan</span><span>{clock.isCurrent ? `${clock.daysLeft} hari lagi` : ''}</span></div>
            <ProgressWithToday pct={spent / limit} color={color} clock={clock} />
            {remaining > 0 && clock.isCurrent && (
              <div className="rc-perday">Jatah aman <b className="num">{formatRupiah(Math.round(perDay))}</b>/hari</div>
            )}

            <button className="rc-hist-btn" onClick={() => setOpenHist((h) => ({ ...h, [cat.id]: !h[cat.id] }))}>
              Riwayat 6 bulan <Icon name={showH ? 'up' : 'down'} size={18} />
            </button>
            {showH && <History6 data={categoryHistory(transactions, cat.id, year, month, 6)} />}
          </div>
        )
      })}

      {unset.length > 0 && (
        <div className="card" style={{ marginTop: 12 }}>
          <button className="rc-unset-head" onClick={() => setShowUnset((v) => !v)}>
            <span>{unset.length} kategori belum punya budget</span><Icon name={showUnset ? 'up' : 'down'} size={20} />
          </button>
          {showUnset && unset.map((cat) => (
            <div key={cat.id} className="rc-unset-row">
              <span>{cat.icon} {cat.name}{spend[cat.id] ? <em className="num"> · {formatRupiahShort(spend[cat.id])} bulan ini</em> : null}</span>
              {editing === cat.id ? renderEditor(cat) : (
                <button className="rc-set-btn" onClick={() => { setEditing(cat.id); setEditVal('') }}>Atur budget</button>
              )}
            </div>
          ))}
        </div>
      )}

      </>}
      {part === 'goals' && <AssetGoals section="goals" transactions={transactions} categories={categories} startingBalances={startingBalances} goals={goals} actions={goalActions} />}
    </div>
  )
}
