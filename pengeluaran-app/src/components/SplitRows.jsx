import Icon from './Icon'
import { formatRupiah } from '../lib/format'
import { uuid } from '../lib/net'

export const partSum = (parts = []) => parts.reduce((s, p) => s + (Number(p.amount) || 0), 0)
export function splitProblem(total, parts, categories) {
  if (!parts?.length) return ''
  if (parts.some((p) => !(Number(p.amount) > 0))) return 'Isi nominal tiap pecahan.'
  if (parts.some((p) => !p.category_id)) return 'Pilih kategori tiap pecahan.'
  if (parts.some((p) => categories.find((c) => c.id === p.category_id)?.has_subcategory && !p.subcategory_id)) return 'Pilih subkategori pecahannya dulu.'
  return partSum(parts) >= Number(total) ? 'Jumlah pecahan harus lebih kecil dari total.' : ''
}
// Satu struk jadi beberapa transaksi. Kategori utama menerima sisanya.
export function splitPayload(p, parts) {
  if (!parts?.length) return [p]
  return [{ ...p, amount: Number(p.amount) - partSum(parts) }, ...parts.map((x) => ({ ...p, amount: Number(x.amount), category_id: x.category_id, subcategory_id: x.subcategory_id || null }))]
}

export default function SplitRows({ total, type, main, parts = [], categories, subcategories, disabled, onChange }) {
  const cats = categories.filter((c) => c.type === type)
  const set = (key, v) => onChange(parts.map((p) => (p.key === key ? { ...p, ...v } : p)))
  const left = Number(total) - partSum(parts)
  return (
    <div className="split-rows">
      {parts.map((p) => {
        const subs = categories.find((c) => c.id === p.category_id)?.has_subcategory ? subcategories.filter((s) => s.category_id === p.category_id) : []
        return (
          <div key={p.key} className="split-row">
            <span className="split-sel">
              <select aria-label="Kategori pecahan" disabled={disabled} value={p.category_id} onChange={(e) => set(p.key, { category_id: e.target.value, subcategory_id: subcategories.find((s) => s.category_id === e.target.value)?.id || null })}><option value="">Kategori</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}</select>
              {subs.length > 0 && <select aria-label="Subkategori pecahan" disabled={disabled} value={p.subcategory_id || ''} onChange={(e) => set(p.key, { subcategory_id: e.target.value })}>{subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
            </span>
            <input inputMode="numeric" aria-label="Nominal pecahan" placeholder="Rp" disabled={disabled} value={p.amount ? Number(p.amount).toLocaleString('id-ID') : ''} onChange={(e) => set(p.key, { amount: Number(e.target.value.replace(/\D/g, '')) })} />
            {!disabled && <button type="button" className="icon-btn small" aria-label="Hapus pecahan" onClick={() => onChange(parts.filter((x) => x.key !== p.key))}><Icon name="close" size={16} /></button>}
          </div>
        )
      })}
      {parts.length > 0 && <p className={`split-left ${left <= 0 ? 'over' : ''}`}>{left > 0 ? <>Sisanya {formatRupiah(left)} masuk {main || 'kategori utama'}</> : 'Pecahannya melebihi total'}</p>}
      {!disabled && <button type="button" className="split-add" onClick={() => onChange([...parts, { key: uuid(), category_id: '', subcategory_id: null, amount: 0 }])}><Icon name="scissors" size={16} />{parts.length ? 'Tambah pecahan' : 'Pecah kategori'}</button>}
    </div>
  )
}
