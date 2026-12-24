import { useMemo, useRef, useState } from 'react'
import Icon from './Icon'
import { whoOptions } from '../config/people'
import { guessColumns, readCSV, toDrafts } from '../lib/bankCsv'
import { learn } from '../lib/chatParser'
import { formatDateID, formatRupiah, formatRupiahShort } from '../lib/format'
import { celebrate, play } from '../lib/sound'

const CONTOH = 'Tanggal;Keterangan;Debet;Kredit\n02/12/2026;QRIS KOPI KENANGAN;28.000;0\n03/12/2026;KARTU DEBIT INDOMARET;146.500;0\n04/12/2026;TARIKAN ATM;500.000;0\n05/12/2026;TRSF CR GAJI;0;8.500.000\n'

export default function Impor({ data, demo, onDone }) {
  const file = useRef(null)
  const [rows, setRows] = useState(null); const [col, setCol] = useState(null); const [meta, setMeta] = useState(null)
  const [wallet, setWallet] = useState(data.wallets.find((w) => /bank|bca|bri|bni|mandiri/i.test(w.name))?.id || data.wallets[0]?.id)
  const [person, setPerson] = useState(() => { try { return localStorage.getItem('bc_person') || 'piggy' } catch { return 'piggy' } })
  const [edit, setEdit] = useState({}); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [showCol, setShowCol] = useState(false); const [n, setN] = useState(60)
  const base = useMemo(() => (rows ? toDrafts(rows, { at: meta.at, col }, { ...data, wallet, person }) : []), [rows, col, meta, wallet, person]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = base.map((d) => ({ ...d, ...edit[d.key] }))
  const on = list.filter((d) => d.on); const empty = on.filter((d) => !d.category_id).length
  const take = (text) => {
    const r = readCSV(text); const g = guessColumns(r)
    if (g.col.date < 0) return setErr('Kolom tanggalnya tidak ketemu. Pastikan file ini mutasi rekening berformat CSV.')
    setErr(''); setEdit({}); setN(60); setRows(r); setMeta(g); setCol(g.col); setShowCol(false); return play('trick')
  }
  const pick = async (f) => {
    if (!f) return
    if (/\.(xlsx?|pdf)$/i.test(f.name)) { setErr(/pdf$/i.test(f.name) ? 'PDF belum bisa dibaca. Unduh mutasinya sebagai CSV, atau buka di Excel lalu simpan sebagai CSV.' : 'Buka file ini di Excel, pilih Simpan sebagai, lalu pilih CSV.'); return }
    take(await f.text())
  }
  const patch = (key, p) => setEdit((e) => ({ ...e, [key]: { ...e[key], ...p } }))
  const setCat = (d, id) => {
    const sub = data.categories.find((c) => c.id === id)?.has_subcategory ? data.subcategories.find((s) => s.category_id === id)?.id || null : null
    setEdit((e) => { const o = { ...e }; for (const x of list) if (x.key === d.key || (x.note === d.note && x.type === d.type && !x.sure)) o[x.key] = { ...o[x.key], category_id: id, subcategory_id: sub, sure: true, corrected: true }; return o })
  }
  const save = async () => {
    if (empty) { play('oops'); return setErr(`${empty} baris belum punya kategori.`) }
    setBusy(true); setErr('')
    try {
      const wait = await data.addTransaction(on.map((d) => ({ type: d.type, person, amount: d.amount, date: d.date, category_id: d.category_id, subcategory_id: d.subcategory_id, wallet_id: wallet, note: d.note || null })))
      on.filter((d) => d.corrected).forEach((d) => learn(d.note, d.category_id))
      celebrate(); return onDone(`${on.length} transaksi ${wait ? 'menunggu internet' : 'masuk'}`)
    } catch (e) { setErr(`Belum tersimpan: ${e.message}`); return setBusy(false) }
  }
  const sel = (k, label) => <div key={k}><label htmlFor={`k${k}`}>{label}</label><select id={`k${k}`} value={col[k]} onChange={(e) => setCol({ ...col, [k]: +e.target.value, ...(k === 'amount' && +e.target.value >= 0 ? { out: -1, in: -1 } : {}), ...((k === 'out' || k === 'in') && +e.target.value >= 0 ? { amount: -1 } : {}) })}><option value={-1}>Tidak ada</option>{Array.from({ length: meta.width }, (_, i) => <option key={i} value={i}>{meta.names[i] || `Kolom ${i + 1}`}</option>)}</select></div>

  if (!rows) return (
    <div>
      <div className="card empty-state drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}>
        <Icon name="upload" size={48} /><h3>Isi bulan yang bolong</h3><p>Unduh mutasi dari internet banking sebagai CSV, lalu pilih di sini. Kamu cek dulu sebelum masuk.</p>
        <button className="btn btn-primary" onClick={() => file.current.click()}>Pilih file CSV</button>
        {demo && <button className="btn btn-ghost" onClick={() => take(CONTOH.replaceAll('/12/2026', `/${String(new Date().getMonth() + 1).padStart(2, '0')}/${new Date().getFullYear()}`))}>Coba pakai contoh</button>}
        <input ref={file} type="file" hidden accept=".csv,.txt,text/csv,text/plain,.xls,.xlsx,.pdf" onChange={(e) => { pick(e.target.files[0]); e.target.value = '' }} />
      </div>
      {err && <p className="form-err" role="alert">{err}</p>}
      <p className="jar-note">File dibaca di perangkat ini saja, tidak dikirim ke mana-mana.</p>
    </div>
  )
  return (
    <div>
      <div className="hero-card"><small>{list.length} baris terbaca</small><b className="num big">{on.length} dipilih</b><small>Masuk {formatRupiahShort(on.filter((d) => d.type === 'income').reduce((s, d) => s + d.amount, 0))}, keluar {formatRupiahShort(on.filter((d) => d.type === 'expense').reduce((s, d) => s + d.amount, 0))}</small></div>
      <div className="card">
        <div className="field two" style={{ marginBottom: 0 }}><div><label htmlFor="iw">Rekening</label><select id="iw" value={wallet} onChange={(e) => setWallet(e.target.value)}>{data.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div><div><label htmlFor="ip">Punya</label><select id="ip" value={person} onChange={(e) => setPerson(e.target.value)}>{whoOptions().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div></div>
        <button className="link" onClick={() => setShowCol(!showCol)}>{showCol ? 'Tutup pengaturan kolom' : 'Angkanya aneh? Atur kolom'}</button>
        {showCol && <div className="field two cols">{sel('date', 'Tanggal')}{sel('desc', 'Keterangan')}{sel('amount', 'Nominal')}{sel('out', 'Uang keluar')}{sel('in', 'Uang masuk')}</div>}
      </div>
      <div className="card">
        {list.length === 0 && <div className="empty-state"><p>Tidak ada baris yang bisa dibaca. Coba atur kolomnya.</p></div>}
        {list.slice(0, n).map((d) => (
          <div key={d.key} className={`imp-row ${d.on ? '' : 'off'}`}>
            <button type="button" className="tick" role="checkbox" aria-checked={d.on} aria-label={`Masukkan ${d.note}`} onClick={() => patch(d.key, { on: !d.on })}><Icon name={d.on ? 'check' : 'plus'} size={16} /></button>
            <div><div className="cat-line"><b title={d.raw}>{d.note}</b><b className={`num tx-amount ${d.type}`}>{d.type === 'income' ? '+' : '-'}{formatRupiah(d.amount)}</b></div>
              <div className="cat-line"><small>{formatDateID(d.date)}{d.twin ? ', sudah tercatat' : d.cash ? ', pakai Pindah uang' : ''}</small>
                <select aria-label={`Kategori ${d.note}`} className={d.on && !d.category_id ? 'warn' : ''} value={d.category_id} onChange={(e) => setCat(d, e.target.value)}><option value="">Pilih kategori</option>{data.categories.filter((c) => c.type === d.type).map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select></div></div>
          </div>
        ))}
        {list.length > n && <button className="btn btn-ghost wide" onClick={() => setN(n + 100)}>Tampilkan {list.length - n} lagi</button>}
      </div>
      {err && <p className="form-err" role="alert">{err}</p>}
      <div className="btn-row"><button className="btn btn-ghost" disabled={busy} onClick={() => setRows(null)}>Ganti file</button><button className="btn btn-primary" disabled={busy || !on.length} onClick={save}>{busy ? 'Menyimpan…' : `Masukkan ${on.length}`}</button></div>
    </div>
  )
}
