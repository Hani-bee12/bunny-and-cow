import { useRef, useState } from 'react'
import Icon from './Icon'
import { ask, DEMO } from '../lib/ask'
import { BOTH, PEOPLE } from '../config/people'
import { toCSV } from '../lib/money'
import { isoOf } from '../lib/chatParser'
import { box } from '../lib/net'
import { formatDateID } from '../lib/format'
import { celebrate } from '../lib/sound'

const TABLES = ['wallets', 'categories', 'subcategories', 'transactions', 'starting_balances', 'goals', 'bills', 'transfers', 'assets', 'debts', 'settings']
export function saveFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export default function Cadangan({ data }) {
  const file = useRef(null); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [last, setLast] = useState(box.get('bc_cadangan', null))
  const day = isoOf(new Date())
  const make = () => {
    if (DEMO) return setMsg('Jalan di aplikasi asli.')
    const tables = Object.fromEntries(TABLES.map((t) => [t, ((t === 'transactions' ? data.transactions.filter((x) => !x.pending) : data[t]) || []).map(({ household_id: _h, ...x }) => x)]))
    saveFile(`bunny-cow-cadangan-${day}.json`, JSON.stringify({ app: 'bunny-cow', versi: 4, dibuat: new Date().toISOString(), tables }), 'application/json')
    box.set('bc_cadangan', day); setLast(day); return setMsg('Cadangan terunduh. Simpan di Drive atau email sendiri, ya.')
  }
  const csv = () => (DEMO ? setMsg('Jalan di aplikasi asli.') : saveFile(`bunny-cow-${day}.csv`, toCSV({ ...data, people: [...PEOPLE, BOTH] }), 'text/csv;charset=utf-8'))
  const back = async (f) => {
    if (!f) return
    let b; try { b = JSON.parse(await f.text()) } catch { b = null }
    if (b?.app !== 'bunny-cow' || !Array.isArray(b.tables?.transactions) || TABLES.some((t) => b.tables[t] && !Array.isArray(b.tables[t]))) return setMsg('Itu bukan file cadangan Bunny & Cow.')
    if (!(await ask(`Pulihkan cadangan ${formatDateID(b.dibuat.slice(0, 10))} berisi ${b.tables.transactions.length} transaksi? Yang terhapus akan kembali, yang pernah diubah kembali seperti isi cadangan. Catatan baru sesudahnya tetap ada.`, 'Pulihkan'))) return undefined
    setBusy(true); setMsg('Memulihkan…')
    try { await data.restore(b.tables); celebrate(); setMsg('Beres. Data sudah kembali.') } catch (e) { setMsg(`Berhenti di tengah: ${e.message}. Aman diulang.`) } finally { setBusy(false) }
    return undefined
  }
  return (
    <div>
      <div className="card empty-state"><Icon name="shield" size={48} /><h3>Simpan salinan</h3><p>{last ? `Cadangan terakhir dari HP ini: ${formatDateID(last)}.` : 'Belum pernah membuat cadangan dari HP ini.'} Sebulan sekali sudah cukup.</p><button className="btn btn-primary" onClick={make}>Unduh cadangan</button></div>
      <div className="more-grid">
        <button className="more-tile" onClick={csv}><Icon name="download" size={34} /><b>Unduh untuk Excel</b><small>Daftar transaksi saja</small></button>
        <button className="more-tile" disabled={busy || DEMO} onClick={() => file.current.click()}><Icon name="upload" size={34} /><b>Pulihkan</b><small>Dari file cadangan</small></button>
      </div>
      <input ref={file} type="file" hidden accept=".json,application/json" onChange={(e) => { back(e.target.files[0]); e.target.value = '' }} />
      {msg && <p className="muted center" role="status">{msg}</p>}
      <p className="jar-note">File cadangan berisi seluruh catatan keuangan dan tidak terkunci. Jangan dibagikan.</p>
    </div>
  )
}
