import { useMemo, useState } from 'react'
import CategoryPie from './CategoryPie'
import { formatRupiah, formatRupiahShort, MONTH_NAMES } from '../lib/format'
import { isSolo, PEOPLE, ofPerson } from '../config/people'
import { cashTotal, walletBalances, billStatus, inYM, isAlloc } from '../lib/money'
import PersonToggle from './PersonToggle'
import { BillRow, PaySheet } from './Tagihan'
import Icon, { Head } from './Icon'
import Sprite from '../world/Sprite'
import { CATEGORY_SCENES } from '../config/categoryScenes'
import CountUp from './CountUp'
import { dueSoon, dayText } from '../lib/wealth'
import { openMissions } from './Misi'
import BunnyCowScene from './BunnyCowScene'
import { CATEGORY_CUSTOM_IMAGES } from '../config/categoryImages'

const CATEGORY_QUIPS = {
  'Kebutuhan Pokok': 'Yang penting-penting duluan, itu baru namanya rapi! 🏠',
  'Makan di Luar': 'Lagi rajin kulineran nih, semoga makanannya enak-enak ya! 🍜',
  'Transportasi': 'Mobilitas jalan terus, semoga gak kena macet mulu! 🚗',
  'Belanja': 'Self reward emang penting, asal jangan kebablasan aja ya hehe 🛍️',
  'Hiburan': 'Kerja keras juga butuh healing, have fun terus! 🎉',
  'Kesehatan': 'Sehat itu investasi paling penting, gapapa banget kok! 💊',
  'Kecantikan': 'Investasi buat tetep pede dan berseri, worth it lah! 💅',
  'Pendidikan': 'Upgrade diri emang gak ada ruginya, terus belajar ya! 🎓',
  'Cicilan': 'Cicilan jalan terus, tetap semangat nyicilnya! 📄',
  'Tagihan': 'Yang wajib-wajib emang harus didahulukan, mantap! 🧾',
  'Sosial': 'Baik banget udah berbagi ke orang lain bulan ini 🤝',
}

function getBudgetMood(value, budget, name) {
  if (!budget) return null
  const ratio = value / budget
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

  if (ratio >= 1.5) {
    return { mood: 'extreme', line: pick([
      `${name}, stop! Mau jatuh miskin bulan depan? 😱`,
      `${name} udah kebablasan parah nih, rem sekarang juga! 🚨💸`,
      `Waduh ${name}, dompetnya udah nangis kejer nih 😭`,
    ]) }
  }
  if (ratio >= 1) {
    return { mood: 'over', line: pick([
      `${name} udah lewat budget bulan ini nih 💛 Yuk direm dikit, pasti bisa!`,
      `${name}, budgetnya udah kebobolan~ waktunya puasa belanja dulu ya 🙈`,
      `Uh oh, ${name} kelewat batas nih. Gapapa kok, besok diperbaiki lagi ya 💪`,
    ]) }
  }
  if (ratio >= 0.7) {
    return { mood: 'near', line: pick([
      `${name}, dikit lagi nembus batas nih! Tahan dulu ya 👀`,
      `Waspada ${name}, budgetnya tinggal recehan lagi nih 💸👀`,
      `Hampir mentok tuh, ${name}. Ayo direm pelan-pelan 🛑`,
    ]) }
  }
  return { mood: 'safe', line: pick([
    `Mantap ${name}, masih aman terkendali! Lanjutkan! 🎉`,
    `${name} jago ngatur budget nih, kasih tepuk tangan! 👏`,
    `Aman jaya, ${name}! Budgetnya masih longgar banget 😌`,
  ]) }
}

export default function Dashboard({ data, year, month, streak = 0, loggedToday = false, inboxCount, onHistory, onNavigate, onChat, onPhoto, onInbox, onTransfer, onWrapped }) {
  const { transactions, categories, wallets } = data
  const [person, setPerson] = useState('all')
  const [story, setStory] = useState(null)
  const [pay, setPay] = useState(null)

  const catMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories])
  const monthTx = useMemo(() => transactions.filter((t) => inYM(t.date, year, month)), [transactions, year, month])
  const shown = useMemo(() => ofPerson(monthTx, person), [monthTx, person])

  const sum = (list) => {
    const r = { income: 0, expense: 0, alloc: 0 }
    for (const t of list) r[t.type === 'income' ? 'income' : isAlloc(catMap, t) ? 'alloc' : 'expense'] += Number(t.amount)
    return { ...r, net: r.income - r.expense - r.alloc }
  }
  const tot = sum(shown)
  const pie = useMemo(() => {
    const m = {}
    for (const t of shown) {
      const c = catMap[t.category_id]
      if (t.type !== 'expense' || c?.is_allocation) continue
      const k = c?.id || 'x'
      m[k] ||= { id: k, name: c?.name || 'Tanpa kategori', icon: c?.icon || '✨', color: c?.color || '#8F88A6', budget: Number(c?.budget_amount) || 0, value: 0 }
      m[k].value += Number(t.amount)
    }
    // satu keluarga warna: yang terbesar paling tegas, sisanya memudar
    return Object.values(m).sort((a, b) => b.value - a.value).map((d, i) => ({ ...d, tone: `color-mix(in srgb, var(--primary) ${[100, 68, 50, 38, 29, 22, 16][Math.min(i, 6)]}%, var(--page2))` }))
  }, [shown, catMap])

  const bills = billStatus(data.bills, transactions, year, month).filter((b) => !b.paid)
  const total = cashTotal(wallets, walletBalances(wallets, transactions, data.transfers, person))
  const soon = data.v4 ? dueSoon(data) : []
  const next = [...soon.map((d) => ({ ...d, debt: true })), ...bills.slice(0, 3)].sort((a, b) => a.due - b.due).slice(0, 4)
  const mission = openMissions(data)
  const rows = PEOPLE.map((p) => ({ p, t: sum(ofPerson(monthTx, p.id)) })).map((r) => ({ ...r, out: r.t.expense + r.t.alloc }))
  const house = rows.reduce((a, r) => a + r.out, 0)
  const maxBar = Math.max(1, ...rows.flatMap((r) => [r.t.income, r.out]))
  const lead = rows[0].out >= rows[1].out ? rows[0] : rows[1]

  const openStory = (d) => {
    const who = person === 'all' ? (isSolo() ? 'Kamu' : 'Bunny & Cow') : PEOPLE.find((p) => p.id === person).name
    setStory({ ...d, scene: CATEGORY_SCENES[d.name] || { piggy: '✨', cow: '✨' }, image: CATEGORY_CUSTOM_IMAGES[d.name] || null, main: `${who} menghabiskan ${formatRupiah(d.value)} untuk ${d.name}`, sub: (person === 'all' && getBudgetMood(d.value, d.budget, who)?.line) || CATEGORY_QUIPS[d.name] || 'Semoga pengeluarannya selalu bermanfaat ya!' })
  }
  const tile = (cls, icon, label, value, preset) => (
    <button type="button" className={`stat ${cls}`} onClick={() => onHistory(preset)}>
      <span><Icon name={icon} size={20} />{label}</span><b className="num"><CountUp value={value} format={formatRupiahShort} /></b>
    </button>
  )

  return (
    <div>
      {inboxCount > 0 && <button type="button" className="inbox-banner" onClick={onInbox}><Icon name="inbox" size={30} /><span><b>{inboxCount} notif bank menunggu</b><small>Cek sebentar, lalu simpan</small></span><Icon name="right" /></button>}

      <div className="quick">
        <button onClick={onChat}><Icon name="chat" size={30} />Ketik</button>
        <button onClick={onPhoto}><Icon name="camera" size={30} />Foto struk</button>
        <button onClick={onInbox}><Icon name="bell" size={30} />Notif bank</button>
        <button onClick={onTransfer}><Icon name="transfer" size={30} />Pindah</button>
      </div>

      <div className={`streak ${loggedToday ? 'done' : ''}`}>
        <Icon name="fire" size={34} />
        <div><b>{streak > 0 ? `${streak} hari berturut-turut` : 'Mulai streak hari ini'}</b><small>{loggedToday ? 'Hari ini sudah tercatat. Bunganya nambah di atas.' : streak > 0 ? 'Catat satu hari ini supaya bunganya tidak layu.' : 'Tiap hari nyatet, satu bunga tumbuh di atas.'}</small></div>
        <span className="streak-week" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < Math.min(7, streak) ? 'on' : ''} />)}</span>
      </div>

      <button type="button" className={`mission-strip ${mission.ready ? 'ready' : ''}`} onClick={() => onNavigate('more', 'missions')}>
        <span className="mission-ico"><Icon name="trophy" size={26} /></span><span><b>{mission.ready ? 'Hadiah misi siap diambil' : 'Misi minggu ini'}</b><small>{mission.list.map((m) => m.title).join(', ')}</small></span>
        <span className="stars" aria-label={`${mission.list.filter((m) => m.done).length} dari ${mission.list.length} selesai`}>{mission.list.map((m) => <Icon key={m.id} name="star" size={20} className={m.done ? 'on' : ''} />)}</span>
      </button>

      <PersonToggle value={person} onChange={setPerson} />
      <div className="stats">
        {tile('income', 'arrowDown', 'Masuk', tot.income, { type: 'income', person })}
        {tile('expense', 'arrowUp', 'Keluar', tot.expense, { type: 'expense', kind: 'consumptive', person })}
        {tile('alloc', 'leaf', 'Alokasi', tot.alloc, { kind: 'allocation', person })}
        {tile(tot.net < 0 ? 'net minus' : 'net', 'coins', 'Sisa', tot.net, { person })}
      </div>

      {next.length > 0 && <>
        <Head icon="repeat" side={<button className="link" onClick={() => onNavigate('plan', 'bills')}>Semua</button>}>Jadwal terdekat</Head>
        <div className="bill-list">{next.map((d) => (d.debt ? <div key={d.id} className={`bill-row ${d.inDays <= 3 ? 'urgent' : ''}`}><div className="bill-date"><b>{d.due.getDate()}</b><small>{MONTH_NAMES[d.due.getMonth()].slice(0, 3)}</small></div><span className="bill-info"><b>{d.icon} {d.name}</b><small>{formatRupiah(d.amount)} · {dayText(d.inDays)}</small></span><button type="button" className="btn btn-small" onClick={() => onNavigate('profile', data.debts.find((x) => x.id === d.id)?.kind || 'cards')}>Buka</button></div> : <BillRow key={d.id} b={d} onPay={setPay} />))}</div>
      </>}

      <Head icon="chart">Ke mana uangnya pergi</Head>
      <div className="card">
        <CategoryPie data={pie} />
        {pie.map((d) => {
          const bud = person === 'all' && d.budget
          const r = bud ? d.value / d.budget : d.value / pie[0].value
          const col = bud ? (r >= 1 ? 'var(--expense)' : r >= 0.8 ? 'var(--warn)' : 'color-mix(in srgb, var(--primary) 50%, var(--page2))') : d.tone
          return (
            <button type="button" key={d.id} className="cat-row" onClick={() => openStory(d)}>
              <span className="cat-icon">{d.icon}</span>
              <span className="cat-mid"><span className="cat-line"><b>{d.name}</b><b className="num">{formatRupiahShort(d.value)}</b></span>
                <span className="bar"><i style={{ width: `${Math.min(r, 1) * 100}%`, background: col }} /></span>
                <small>{Math.round((d.value / tot.expense) * 100)}% dari belanja{bud ? (r >= 1 ? <b className="over">, lewat {formatRupiahShort(d.value - d.budget)}</b> : `, budget ${formatRupiahShort(d.budget)}`) : ''}</small></span>
            </button>
          )
        })}
      </div>

      {person === 'all' && !isSolo() && <>
        <Head icon="users">Siapa menanggung apa</Head>
        <div className="card">
          <p className="lead">{house > 0 ? <>Rumah tangga keluar <b>{formatRupiahShort(house)}</b>. {lead.p.name} menanggung <b>{Math.round((lead.out / house) * 100)}%</b>.</> : 'Belum ada pengeluaran bulan ini.'}</p>
          {house > 0 && <div className="split">{rows.map(({ p, out }) => <i key={p.id} style={{ width: `${(out / house) * 100}%`, background: p.color }} />)}</div>}
          {rows.map(({ p, t, out }) => (
            <button type="button" key={p.id} className="member" onClick={() => onHistory({ person: p.id })}>
              <Sprite id={p.id} size={38} />
              <span className="member-mid">
                <span className="cat-line"><b>{p.name}</b><b className="num" style={{ color: t.net >= 0 ? 'var(--income)' : 'var(--expense)' }}>{t.net >= 0 ? '+' : '−'}{formatRupiahShort(Math.abs(t.net))}</b></span>
                <span className="mbar"><small>Masuk</small><span className="bar"><i style={{ width: `${(t.income / maxBar) * 100}%`, background: 'var(--income)' }} /></span><small className="num">{formatRupiahShort(t.income)}</small></span>
                <span className="mbar"><small>Keluar</small><span className="bar"><i style={{ width: `${(out / maxBar) * 100}%`, background: p.color }} /></span><small className="num">{formatRupiahShort(out)}</small></span>
              </span>
            </button>
          ))}
        </div>
      </>}

      <button type="button" className="hero-card tap" onClick={() => onNavigate('profile', 'wallets')}>
        <small>Total saldo rekening</small><b className="num big"><CountUp value={total} format={formatRupiah} /></b><small className="go">Lihat rekening <Icon name="right" size={16} /></small>
      </button>

      <button type="button" className="wrap-ticket" onClick={onWrapped}><Sprite id="piggy" size={40} /><span><b>Pasar Malam Wrapped</b><small>{isSolo() ? '7 stan, angkanya punyamu' : '8 stan, angkanya punya kalian'}</small></span><em>Main</em></button>

      {pay && <PaySheet bill={pay} data={data} onClose={() => setPay(null)} />}
      {story && (
        <div className="wrapped-overlay" onClick={() => setStory(null)}>
          <button className="icon-btn wrapped-close" onClick={() => setStory(null)} aria-label="Tutup"><Icon name="close" /></button>
          <div className="category-story-scene">{story.image ? <img src={story.image} alt="" className="category-story-photo" /> : <BunnyCowScene piggyProp={story.scene.piggy} cowProp={story.scene.cow} />}</div>
          <div className="wrapped-slide-content"><h1>{story.main}</h1><p>{story.sub}</p></div>
          <div className="wrapped-nav-hint">Ketuk di mana saja untuk menutup</div>
        </div>
      )}
    </div>
  )
}
