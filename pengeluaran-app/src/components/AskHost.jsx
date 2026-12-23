import { useEffect, useState } from 'react'

export default function AskHost() {
  const [q, setQ] = useState(null)
  useEffect(() => { const on = (e) => setQ(e.detail); window.addEventListener('bc:ask', on); return () => window.removeEventListener('bc:ask', on) }, [])
  if (!q) return null
  const end = (v) => { q.done(v); setQ(null) }
  return (
    <div className="modal-backdrop ask" onClick={() => end(false)}>
      <div className="ask-box" role="alertdialog" aria-label={q.text} onClick={(e) => e.stopPropagation()}><p>{q.text}</p>
        <div className="btn-row"><button className="btn btn-ghost" autoFocus onClick={() => end(false)}>Batal</button><button className="btn btn-danger" onClick={() => end(true)}>{q.yes}</button></div></div>
    </div>
  )
}
