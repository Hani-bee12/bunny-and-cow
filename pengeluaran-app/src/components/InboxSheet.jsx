import { useMemo, useState } from 'react'
import Sheet from './Sheet'
import DraftCard, { draftProblem, toPayload } from './DraftCard'
import { parseNotif } from '../lib/notif'
import { parseReceipt } from '../lib/receipt'
import { isoOf, learn } from '../lib/chatParser'
import { celebrate, play } from '../lib/sound'

// Notif bank yang masuk dari HP. Tidak ada yang tercatat sebelum disetujui di sini.
export default function InboxSheet({ inbox, data, onClose, onConnect }) {
  const { categories, subcategories, wallets, transactions } = data
  const [edits, setEdits] = useState({})
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState({})
  const drafts = useMemo(() => inbox.map((n) => {
    let person = 'piggy'; let wallet
    try { person = localStorage.getItem('bc_person') || person; wallet = localStorage.getItem('bc_wallet') } catch { /* abaikan */ }
    const long = n.raw.split('\n').length > 4 // teks hasil tangkapan layar
    const it = (long ? parseReceipt : parseNotif)(n.raw, { categories, wallets, subcategories, defaultPerson: person, defaultWalletId: wallets.some((w) => w.id === wallet) ? wallet : wallets[0]?.id, now: new Date(n.created_at) })
    return { n, it: it && { ...it, date: it.date || isoOf(new Date(n.created_at)) } }
  }), [inbox, categories, subcategories, wallets])

  const save = async (n, it) => {
    const bad = draftProblem(it, categories)
    if (bad) { play('oops'); setErr((e) => ({ ...e, [n.id]: bad })); return }
    setBusy(n.id)
    try { await data.addTransaction(toPayload(it)); if (it.corrected) learn(it.note, it.category_id); await data.deleteInbox(n.id); celebrate() } catch (e) { setErr((x) => ({ ...x, [n.id]: `Belum tersimpan: ${e.message}` })) } finally { setBusy(null) }
  }
  return (
    <Sheet title="Notif bank masuk" onClose={onClose}>
      {drafts.length === 0 && (
        <div className="empty-state"><p>Belum ada notif baru. Kalau HP belum tersambung, atur dulu sekali saja.</p><button className="btn btn-primary" onClick={onConnect}>Sambungkan HP</button></div>
      )}
      <div className="draft-list">
        {drafts.map(({ n, it }) => {
          const v = it && { ...it, ...edits[n.id] }
          return (
            <div key={n.id} className="inbox-item">
              <p className="raw">{n.raw}</p>
              {v ? <DraftCard it={v} categories={categories} subcategories={subcategories} wallets={wallets} transactions={transactions} disabled={busy === n.id} onChange={(p) => setEdits((e) => ({ ...e, [n.id]: { ...e[n.id], ...p } }))} />
                : <p className="draft-hint">Nggak ketemu transaksi di pesan ini.</p>}
              {err[n.id] && <p className="form-err">{err[n.id]}</p>}
              <div className="btn-row">
                <button className="btn btn-ghost" disabled={busy === n.id} onClick={() => data.deleteInbox(n.id)}>Abaikan</button>
                {v && <button className="btn btn-primary" disabled={busy === n.id} onClick={() => save(n, v)}>{busy === n.id ? 'Menyimpan…' : 'Simpan'}</button>}
              </div>
            </div>
          )
        })}
      </div>
    </Sheet>
  )
}
