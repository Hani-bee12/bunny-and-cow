import Icon from './Icon'
import { isSolo, whoOptions } from '../config/people'
import SplitRows, { splitPayload, splitProblem } from './SplitRows'
import { formatRupiah, formatDateID } from '../lib/format'
import { findTwin } from '../lib/money'

// Kartu cek sebelum simpan. Dipakai chat, struk, dan notif bank.
export default function DraftCard({ it, categories, subcategories, wallets, transactions = [], disabled, onChange, onRemove }) {
  const cats = categories.filter((c) => c.type === it.type)
  const cat = categories.find((c) => c.id === it.category_id)
  const subs = subcategories.filter((s) => s.category_id === it.category_id)
  const isIncome = it.type === 'income'
  const twin = disabled ? null : findTwin(it, transactions)
  const setCat = (id) => {
    const c = categories.find((x) => x.id === id)
    onChange({ category_id: id, sure: true, corrected: true, subcategory_id: c?.has_subcategory ? subcategories.find((s) => s.category_id === id)?.id || null : null })
  }
  return (
    <div className={`draft-card ${isIncome ? 'income' : ''}`}>
      <div className="draft-top">
        <button type="button" className="draft-type" disabled={disabled} aria-label="Ganti jenis transaksi"
          onClick={() => onChange({ type: isIncome ? 'expense' : 'income', category_id: '', subcategory_id: null, sure: false, parts: [] })}>
          <Icon name={isIncome ? 'arrowDown' : 'arrowUp'} size={16} />{isIncome ? 'Pemasukan' : cat?.is_allocation ? 'Alokasi' : 'Pengeluaran'}
        </button>
        {onRemove && !disabled && <button type="button" className="icon-btn small" onClick={onRemove} aria-label="Buang"><Icon name="close" size={16} /></button>}
      </div>
      <label className="draft-amount num">Rp
        <input inputMode="numeric" aria-label="Nominal" disabled={disabled} value={it.amount ? Number(it.amount).toLocaleString('id-ID') : ''} onChange={(e) => onChange({ amount: Number(e.target.value.replace(/\D/g, '')) })} />
      </label>
      <input className="draft-note" aria-label="Catatan" disabled={disabled} value={it.note || ''} placeholder="Catatan" onChange={(e) => onChange({ note: e.target.value })} />
      <div className="draft-chips">
        <select aria-label="Kategori" className={it.sure && it.category_id ? '' : 'warn'} disabled={disabled} value={it.category_id} onChange={(e) => setCat(e.target.value)}>
          <option value="">Pilih kategori</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
        {cat?.has_subcategory && (
          <select aria-label="Subkategori" disabled={disabled} value={it.subcategory_id || ''} onChange={(e) => onChange({ subcategory_id: e.target.value })}>
            <option value="">Subkategori</option>
            {subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <select aria-label="Rekening" disabled={disabled} value={it.wallet_id} onChange={(e) => onChange({ wallet_id: e.target.value })}>
          {wallets.map((w) => <option key={w.id} value={w.id}>{w.icon} {w.name}</option>)}
        </select>
        {!isSolo() && <select aria-label="Punya siapa" disabled={disabled} value={it.person} onChange={(e) => onChange({ person: e.target.value })}>
          {whoOptions().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>}
        <input type="date" aria-label="Tanggal" disabled={disabled} value={it.date} onChange={(e) => onChange({ date: e.target.value })} />
      </div>
      {(!disabled || it.parts?.length > 0) && <SplitRows total={it.amount} type={it.type} main={cat?.name} parts={it.parts} categories={categories} subcategories={subcategories} disabled={disabled} onChange={(parts) => onChange({ parts })} />}
      {!disabled && !it.sure && it.category_id && <p className="draft-hint"><Icon name="warn" size={16} />Kategorinya masih tebakan.</p>}
      {!disabled && it.hint && <p className="draft-hint"><Icon name="warn" size={16} />{it.hint}</p>}
      {twin && <p className="draft-hint strong"><Icon name="warn" size={16} />Mirip {twin.note || 'transaksi'} {formatRupiah(twin.amount)} tanggal {formatDateID(twin.date)}. Dobel?</p>}
    </div>
  )
}

export function draftProblem(it, categories) {
  if (!(Number(it.amount) > 0)) return 'Nominalnya belum diisi.'
  const cat = categories.find((c) => c.id === it.category_id)
  if (!cat) return 'Pilih kategorinya dulu.'
  if (cat.has_subcategory && !it.subcategory_id) return 'Pilih subkategorinya dulu.'
  if (!it.wallet_id) return 'Pilih rekeningnya dulu.'
  if (!it.date) return 'Isi tanggalnya dulu.'
  return splitProblem(it.amount, it.parts, categories)
}
// Selalu daftar: struk yang dipecah menjadi beberapa transaksi
export const toPayload = (it) => splitPayload({
  type: it.type, person: it.person, amount: Number(it.amount), date: it.date, category_id: it.category_id,
  subcategory_id: it.subcategory_id || null, wallet_id: it.wallet_id, note: it.note || null,
}, it.parts)
