import { useEffect, useMemo, useRef, useState } from 'react'
import { parseMessage, detectQuery, learn } from '../lib/chatParser'
import { looksLikeNotif, parseNotif } from '../lib/notif'
import { readImage, parseReceipt } from '../lib/receipt'
import { walletBalances } from '../lib/money'
import { celebrate, play } from '../lib/sound'
import DraftCard, { draftProblem, toPayload } from './DraftCard'
import { DEMO } from '../lib/ask'
import Icon from './Icon'
import Sprite from '../world/Sprite'
import { PEOPLE, getPerson, isSolo } from '../config/people'
import { formatRupiah, MONTH_NAMES } from '../lib/format'

const SUGGESTIONS = ['kopi 25rb gopay', 'makan siang 35rb, parkir 5rb', 'gaji 8jt', 'nabung 500rb', 'rekap bulan ini', 'sisa budget makan']

const SAVE_QUIPS = ['Siap, sudah masuk buku!', 'Tercatat rapi.', 'Beres! Dompet makin transparan.', 'Satu lagi tercatat, mantap!']
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const store = {
  get: (k, d) => { try { return localStorage.getItem(k) || d } catch { return d } },
  set: (k, v) => { try { localStorage.setItem(k, v) } catch { /* abaikan */ } },
}

let uid = 0
const nid = () => ++uid

export default function ChatLogger({ categories, subcategories, wallets, transactions, transfers, streak, loggedToday, initialText, autoPhoto, onSave, onClose, onOpenForm }) {
  const [person, setPerson] = useState(store.get('bc_person', 'piggy'))
  const [messages, setMessages] = useState(() => [{
    id: nid(), role: 'bot', kind: 'text',
    text: 'Ketik kayak lagi chat, foto struk, atau tempel notif bank. Nanti aku catatkan.\nContoh: "kopi 25rb gopay" atau "bensin 50k kemarin".',
  }])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const fileRef = useRef(null)
  const started = useRef(false)

  const catMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories])
  const now = new Date()

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, typing])
  useEffect(() => {
    if (started.current) return
    started.current = true
    if (initialText) send(initialText)
    else if (autoPhoto) fileRef.current?.click()
    else if (window.matchMedia('(min-width: 700px)').matches) inputRef.current?.focus()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const changePerson = (id) => { setPerson(id); store.set('bc_person', id) }

  const botSay = (msg, delay = 550) => {
    setTyping(true)
    setTimeout(() => {
      setTyping(false)
      setMessages((m) => [...m, { id: nid(), role: 'bot', ...msg }])
    }, delay)
  }

  // ---- jawab pertanyaan ----
  const monthStats = () => {
    let income = 0, expense = 0, alloc = 0
    for (const t of transactions) {
      const d = new Date(t.date)
      if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) continue
      if (t.type === 'income') income += Number(t.amount)
      else if (catMap[t.category_id]?.is_allocation) alloc += Number(t.amount)
      else expense += Number(t.amount)
    }
    return { income, expense, alloc, net: income - expense - alloc }
  }
  const catSpent = (id) => transactions.reduce((s, t) => {
    const d = new Date(t.date)
    return s + (t.type === 'expense' && t.category_id === id && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() ? Number(t.amount) : 0)
  }, 0)

  const answerQuery = (q) => {
    if (q.kind === 'summary') {
      const s = monthStats()
      return `${MONTH_NAMES[now.getMonth()]}: masuk ${formatRupiah(s.income)}, keluar ${formatRupiah(s.expense)}, alokasi ${formatRupiah(s.alloc)}. Sisa ${formatRupiah(s.net)} ${s.net >= 0 ? '💖' : '😭'}`
    }
    if (q.kind === 'balance') {
      const bal = walletBalances(wallets, transactions, transfers)
      const lines = wallets.map((w) => `${w.icon} ${w.name}: ${formatRupiah(bal[w.id])}`)
      return lines.join('\n') || 'Belum ada rekening.'
    }
    if (q.kind === 'streak') {
      return streak > 0 ? `Sudah ${streak} hari berturut-turut nyatet. Jangan putus ya!` : 'Belum ada streak. Catat satu transaksi hari ini buat mulai.'
    }
    if (q.kind === 'budget') {
      const cat = categories.find((c) => c.type === 'expense' && q.text.includes(c.name.toLowerCase().split(' ')[0]))
      if (!cat) return 'Kategori mana nih? Coba "sisa budget makan" atau "sisa budget hiburan"'
      if (!Number(cat.budget_amount)) return `${cat.icon} ${cat.name} belum punya budget. Atur di tab Rencana ya!`
      const left = Number(cat.budget_amount) - catSpent(cat.id)
      return left >= 0
        ? `${cat.icon} ${cat.name}: sisa ${formatRupiah(left)} dari ${formatRupiah(cat.budget_amount)}`
        : `${cat.icon} ${cat.name}: udah lewat ${formatRupiah(-left)} dari budget ${formatRupiah(cat.budget_amount)}`
    }
    return 'Hmm, gue belum ngerti itu'
  }

  const ctx = () => ({
    categories, subcategories, wallets, defaultPerson: person,
    defaultWalletId: wallets.some((w) => w.id === store.get('bc_wallet', '')) ? store.get('bc_wallet', '') : wallets[0]?.id,
  })

  const send = (raw) => {
    const text = (raw ?? input).trim()
    if (!text) return
    setInput('')
    setMessages((m) => [...m, { id: nid(), role: 'user', kind: 'text', text }])

    const q = looksLikeNotif(text) ? null : detectQuery(text)
    if (q) return botSay({ kind: 'text', text: answerQuery(q) })

    const n = looksLikeNotif(text) ? parseNotif(text, ctx()) : null
    const items = n ? [n] : parseMessage(text, ctx())
    if (items.length === 0) {
      return botSay({ kind: 'text', text: 'Nominalnya belum ketemu. Coba tulis "kopi 25rb" atau "gaji 8jt".' })
    }
    botSay({ kind: 'preview', items: items.map((it) => ({ ...it, key: nid() })), saved: false, text: items.length > 1 ? `Dapat ${items.length} transaksi. Cek dulu ya:` : 'Begini, sudah benar?' })
  }

  const readPhoto = async (file) => {
    if (!file) return
    const id = nid()
    const url = URL.createObjectURL(file)
    setMessages((m) => [...m, { id, role: 'user', kind: 'photo', url, progress: 0.05 }])
    const setP = (patch) => setMessages((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)))
    try {
      const text = await readImage(file, (v) => setP({ progress: v }))
      setP({ progress: 1 })
      const it = parseReceipt(text, ctx())
      if (!it) { play('oops'); return botSay({ kind: 'text', text: 'Fotonya kebaca, tapi nominalnya nggak ketemu. Coba foto lebih dekat dan terang, atau ketik saja totalnya.' }, 200) }
      botSay({ kind: 'preview', items: [{ ...it, key: nid() }], saved: false, text: 'Dari foto, aku baca begini. Cek nominalnya ya:' }, 200)
    } catch (e) {
      console.error(e); setP({ progress: 1 }); play('oops')
      botSay({ kind: 'text', text: DEMO ? 'Baca foto belum jalan di versi coba. Di aplikasi aslinya jalan. Ketik saja dulu, ya.' : 'Belum bisa baca foto ini. Pertama kali dipakai perlu internet untuk mengunduh pembaca huruf. Coba lagi, atau ketik manual.' }, 200)
    }
  }

  const updateItem = (msgId, key, patch) => {
    setMessages((ms) => ms.map((m) => m.id !== msgId ? m : {
      ...m,
      items: m.items.map((it) => (it.key !== key ? it : { ...it, ...patch })),
    }))
  }
  const removeItem = (msgId, key) => {
    setMessages((ms) => ms.map((m) => m.id !== msgId ? m : { ...m, items: m.items.filter((it) => it.key !== key) }))
  }

  const budgetQuip = (item) => {
    const cat = catMap[item.category_id]
    if (!cat || item.type !== 'expense' || !Number(cat.budget_amount)) return ''
    const spent = catSpent(cat.id) + item.amount
    const r = spent / Number(cat.budget_amount)
    const who = getPerson(item.person)?.name || 'Kalian'
    if (r >= 1.5) return `\n${who}, ${cat.name} udah ${Math.round(r * 100)}% dari budget. Stop dulu, jangan sampai jatuh miskin bulan depan!`
    if (r >= 1) return `\n${cat.name} jebol, udah ${Math.round(r * 100)}% dari budget. Rem dikit ya, ${who}!`
    if (r >= 0.8) return `\n${cat.name} udah ${Math.round(r * 100)}% budget. Tinggal ${formatRupiah(Number(cat.budget_amount) - spent)}.`
    return `\n${cat.name} masih aman (${Math.round(r * 100)}% dari budget).`
  }

  const saveMessage = async (msg) => {
    const bad = msg.items.map((it) => draftProblem(it, categories)).find(Boolean)
    if (bad) { play('oops'); return botSay({ kind: 'text', text: bad }, 200) }
    setMessages((ms) => ms.map((m) => m.id === msg.id ? { ...m, saving: true } : m))
    try {
      const rows = msg.items.flatMap(toPayload)
      const wait = await onSave(rows)
      msg.items.forEach((it) => { if (it.corrected) learn(it.note, it.category_id) })
      celebrate()
      store.set('bc_wallet', msg.items[0].wallet_id)
      setMessages((ms) => ms.map((m) => m.id === msg.id ? { ...m, saving: false, saved: true } : m))
      const quip = rows.map(budgetQuip).join('')
      const total = msg.items.reduce((s, it) => s + it.amount, 0)
      const newStreak = loggedToday ? streak : streak + 1
      botSay({ kind: 'saved', text: `${wait ? 'Lagi offline, jadi aku simpan di HP dulu. Nanti terkirim sendiri. ' : ''}${pick(SAVE_QUIPS)}${quip}${newStreak <= 1 ? '\nStreak nyatet dimulai!' : `\nStreak ${newStreak} hari berturut-turut, lanjutkan!`}`, total }, 500)
    } catch (e) {
      setMessages((ms) => ms.map((m) => m.id === msg.id ? { ...m, saving: false } : m))
      botSay({ kind: 'text', text: `Gagal nyimpen ${e.message || ''}` }, 300)
    }
  }

  const dismiss = (msg) => setMessages((ms) => ms.map((m) => m.id === msg.id ? { ...m, saved: true, dismissed: true } : m))

  const p = getPerson(person)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="chat-sheet" role="dialog" aria-label="Catat cepat" onClick={(e) => e.stopPropagation()}>
        <div className="chat-head">
          <Sprite id={p?.id} size={40} className="bob" />
          <div className="chat-title">
            <h3>Catat cepat</h3>
            {!isSolo() && <div className="mini-toggle">
              {PEOPLE.map((x) => (
                <button key={x.id} aria-pressed={person === x.id} className={person === x.id ? 'active' : ''} style={person === x.id ? { background: x.color } : {}} onClick={() => changePerson(x.id)}>{x.name}</button>
              ))}
            </div>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="close" /></button>
        </div>

        <div className="chat-body">
          {messages.map((m) => (
            <div key={m.id} className={`bubble-row ${m.role}`}>
              {m.role === 'bot' && <Sprite id={p?.id} size={26} />}
              <div className={`bubble ${m.role} ${m.kind}`}>
                {m.kind === 'photo' && (
                  <div className={`photo ${m.progress < 1 ? 'reading' : ''}`}>
                    <img src={m.url} alt="Foto struk yang dikirim" />
                    {m.progress < 1 && <span className="photo-bar"><i style={{ width: `${m.progress * 100}%` }} /></span>}
                    {m.progress < 1 && <small>Membaca struk {Math.round(m.progress * 100)}%</small>}
                  </div>
                )}
                {m.text && <div className="bubble-text">{m.text}</div>}
                {m.kind === 'preview' && !m.dismissed && (
                  <div className="draft-list">
                    {m.items.map((it) => (
                      <DraftCard key={it.key} it={it} categories={categories} subcategories={subcategories} wallets={wallets} transactions={transactions}
                        disabled={m.saved || m.saving} onChange={(patch) => updateItem(m.id, it.key, patch)} onRemove={m.items.length > 1 ? () => removeItem(m.id, it.key) : null} />
                    ))}
                    {!m.saved && (
                      <div className="btn-row">
                        <button className="btn btn-ghost" disabled={m.saving} onClick={() => dismiss(m)}>Batal</button>
                        <button className="btn btn-primary" disabled={m.saving} onClick={() => saveMessage(m)}>
                          {m.saving ? 'Menyimpan…' : m.items.length > 1 ? `Simpan ${m.items.length} transaksi` : 'Simpan'}
                        </button>
                      </div>
                    )}
                    {m.saved && <div className="draft-done"><Icon name="check" size={18} />Tersimpan</div>}
                  </div>
                )}
                {m.dismissed && <small>Dibatalkan</small>}
              </div>
            </div>
          ))}
          {typing && <div className="bubble-row bot"><Sprite id={p?.id} size={26} /><div className="bubble bot typing"><i /><i /><i /></div></div>}
          <div ref={endRef} />
        </div>

        <div className="chat-suggest">
          <button onClick={onOpenForm}><Icon name="form" size={16} />Isi form</button>
          {SUGGESTIONS.map((t) => <button key={t} onClick={() => send(t)}>{t}</button>)}
        </div>
        <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send() }}>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { readPhoto(e.target.files?.[0]); e.target.value = '' }} />
          <button type="button" className="cam" onClick={() => fileRef.current?.click()} aria-label="Foto struk"><Icon name="camera" size={24} /></button>
          <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Tulis catatan" placeholder="makan siang 35rb" enterKeyHint="send" />
          <button type="submit" disabled={!input.trim()} aria-label="Kirim"><Icon name="send" size={22} /></button>
        </form>
      </div>
    </div>
  )
}
