import { useState } from 'react'
import Icon from './Icon'
import Sheet from './Sheet'
import { ask } from '../lib/ask'
import { uuid } from '../lib/net'
import { celebrate, play } from '../lib/sound'
import { dayText } from '../lib/wealth'
import { formatDateID, formatRupiah, formatRupiahShort } from '../lib/format'

const away = (d) => { const n = new Date(); return Math.round((new Date(`${d}T00:00`) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5) }
const sorted = (l) => [...l].sort((a, b) => a.done - b.done || (a.date || '9999').localeCompare(b.date || '9999'))

function ItemForm({ item, goal, onSave, onDelete, onClose }) {
  const [f, setF] = useState(item || { name: '', amount: '', date: '' })
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const run = async (fn) => { setBusy(true); try { await fn(); onClose() } catch (e) { setErr(`Belum tersimpan: ${e.message}`); setBusy(false) } }
  return (
    <Sheet title={item ? 'Ubah checklist' : 'Tambah checklist'} onClose={onClose}>
      <div className="field"><label htmlFor="gn">Yang perlu disiapkan</label><input id="gn" type="text" value={f.name} placeholder="mis. Tiket pesawat" onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div className="field two">
        <div><label htmlFor="ga">Budget (Rp)</label><input id="ga" inputMode="numeric" value={f.amount ? Number(f.amount).toLocaleString('id-ID') : ''} placeholder="0" onChange={(e) => setF({ ...f, amount: Number(e.target.value.replace(/\D/g, '')) })} /></div>
        <div><label htmlFor="gd">Tanggal</label><input id="gd" type="date" value={f.date || ''} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
      </div>
      {f.date && f.date > goal.target_date && <p className="draft-hint"><Icon name="warn" size={16} />Tanggal ini lewat dari target goal, {formatDateID(goal.target_date)}.</p>}
      {err && <p className="form-err">{err}</p>}
      <button className="btn btn-primary" disabled={busy || !f.name.trim()} onClick={() => run(() => onSave({ ...f, name: f.name.trim(), amount: Number(f.amount) || 0, date: f.date || null }))}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
      {item && <button className="btn btn-danger" onClick={async () => { if (await ask(`Hapus "${item.name}" dari checklist?`)) run(onDelete) }}>Hapus</button>}
    </Sheet>
  )
}

// Rincian goal: tiap butir punya budget dan tanggal sendiri.
export default function GoalList({ goal, onUpdate }) {
  const items = goal.items || []
  const [form, setForm] = useState(null); const [err, setErr] = useState('')
  const save = (l) => onUpdate(goal.id, { items: l })
  const sum = items.reduce((s, x) => s + x.amount, 0); const done = items.filter((x) => x.done)
  const gap = sum - Number(goal.target_amount)
  const toggle = async (x) => { const l = items.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)); setErr(''); try { await save(l); if (x.done) play('tap'); else if (l.every((y) => y.done)) celebrate(); else play('coin') } catch (e) { setErr(`Belum tersimpan: ${e.message}`) } }
  return (
    <div className="goal-list">
      <div className="goal-list-head"><b>Checklist</b>{items.length > 0 && <small>{done.length} dari {items.length} beres</small>}<button type="button" className="btn btn-small" onClick={() => setForm('new')}><Icon name="plus" size={16} />Tambah</button></div>
      {items.length === 0 && <small>Pecah goal ini jadi langkah kecil, lengkap dengan budget dan tanggalnya.</small>}
      {sorted(items).map((x) => { const n = x.date ? away(x.date) : null; return (
        <div key={x.id} className={`goal-item ${x.done ? 'done' : 'off'}`}>
          <button type="button" className="tick" role="checkbox" aria-checked={x.done} aria-label={x.name} onClick={() => toggle(x)}>{x.done && <Icon name="check" size={16} />}</button>
          <button type="button" className="goal-item-main" onClick={() => setForm(x)}><span><b>{x.name}</b>{x.date && <small className={!x.done && n < 0 ? 'neg' : ''}>{formatDateID(x.date)}{x.done ? '' : `, ${dayText(n).toLowerCase()}`}</small>}</span>{x.amount > 0 && <b className="num">{formatRupiah(x.amount)}</b>}</button>
        </div>) })}
      {sum > 0 && <div className="goal-sum"><span>Total checklist<small>{done.length ? `Beres ${formatRupiahShort(done.reduce((s, x) => s + x.amount, 0))}, ` : ''}{gap > 0 ? `lebih ${formatRupiahShort(gap)} dari target` : gap < 0 ? `sisa ${formatRupiahShort(-gap)} belum dirinci` : 'pas dengan target'}</small></span><b className="num">{formatRupiah(sum)}</b></div>}
      {sum > 0 && gap !== 0 && <button type="button" className="link" onClick={async () => { if (await ask(`Ubah target ${goal.name} jadi ${formatRupiah(sum)}, sama dengan total checklist?`, 'Ubah target')) onUpdate(goal.id, { target_amount: sum }).catch((e) => setErr(e.message)) }}>Samakan target dengan checklist</button>}
      {err && <p className="form-err">{err}</p>}
      {form && <ItemForm goal={goal} item={form === 'new' ? null : form} onClose={() => setForm(null)} onSave={(v) => save(form === 'new' ? [...items, { id: uuid(), done: false, ...v }] : items.map((y) => (y.id === form.id ? { ...y, ...v } : y)))} onDelete={() => save(items.filter((y) => y.id !== form.id))} />}
    </div>
  )
}
