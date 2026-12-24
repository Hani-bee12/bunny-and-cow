import { ask } from '../lib/ask'
import { useState } from 'react'
import Icon from './Icon'
import { jarOf } from '../lib/budget'
import { isBothOn } from '../config/people'

const EMOJI_CHOICES = ['🏠','🍽️','🚗','🛍️','🎉','💊','💄','🎓','📄','🧾','🤝','🌱','📈','✨','💼','✈️','⭐','🎁','🎀','💰','💵','🏦','📱','🧴','🐾','📚','🎮','☕']
const COLOR_CHOICES = ['#4CAF7D','#FF9F45','#4FA8E0','#F45B9E','#9B7EDE','#FF7A9C','#E754C2','#F5C445','#7C8DB5','#6E7FA3','#FF8B6A','#2FBF9F','#1FA98A','#B0AEC7','#34B87A','#FFB648','#C67EF0']

export default function Settings({ categories, subcategories, actions }) {
  const [tab, setTab] = useState('expense')
  const [showNewCat, setShowNewCat] = useState(false)

  const expenseCats = categories.filter((c) => c.type === 'expense').sort((a, b) => a.sort_order - b.sort_order)
  const incomeCats = categories.filter((c) => c.type === 'income').sort((a, b) => a.sort_order - b.sort_order)

  return (
    <div>

      <div className="filter-row">
        <select value={tab} onChange={(e) => setTab(e.target.value)}>
          <option value="expense">Pengeluaran</option>
          <option value="income">Pemasukan</option>
        </select>
        <button className="btn btn-ghost" style={{ padding: '9px 16px' }} onClick={() => setShowNewCat(true)}>
          + Kategori Baru
        </button>
      </div>

      <div className="card category-mgmt-group">
        {(tab === 'expense' ? expenseCats : incomeCats).map((c) => (
          <CategoryRow
            key={c.id}
            category={c}
            subcategories={subcategories.filter((s) => s.category_id === c.id)}
            actions={actions}
          />
        ))}
      </div>

      {showNewCat && (
        <NewCategoryModal type={tab} onClose={() => setShowNewCat(false)} onSave={actions.addCategory} nextSort={categories.filter(c=>c.type===tab).length + 1} />
      )}
    </div>
  )
}

function CategoryRow({ category, subcategories, actions }) {
  const [open, setOpen] = useState(false)
  const [newSub, setNewSub] = useState('')
  return (
    <div className="cat-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
        <span className="cat-icon">{category.icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>
            {category.name}
            {category.type === 'expense' && !category.is_allocation && isBothOn() && <select className="jar-sel" aria-label={`Kantong ${category.name}`} value={jarOf(category)} onChange={(e) => actions.updateCategory(category.id, { jar: e.target.value })}><option value="need">🏠 Kebutuhan</option><option value="want">🎈 Keinginan</option></select>}
            {category.is_allocation && <span className="chip" style={{ background: 'var(--alloc-soft)', color: 'var(--alloc)', marginLeft: 6, fontSize: 10.5, padding: '2px 8px' }}>Alokasi</span>}
          </div>
        </div>
        {category.has_subcategory && (
          <button className="icon-btn" onClick={() => setOpen((o) => !o)}><Icon name={open ? 'up' : 'down'} size={18} /></button>
        )}
        <button
          className="icon-btn"
          onClick={async () => {
            if (await ask(`Hapus kategori "${category.name}"?`)) await actions.deleteCategory(category.id)
          }}
         aria-label="Hapus"><Icon name="trash" size={18} /></button>
      </div>

      {category.has_subcategory && open && (
        <div style={{ paddingLeft: 50 }}>
          <div style={{ marginBottom: 6 }}>
            {subcategories.map((s) => (
              <span key={s.id} className="subcat-pill">
                {s.name}
                <button
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink3)' }}
                  onClick={async () => await actions.deleteSubcategory(s.id)}
                 aria-label="Hapus"><Icon name="close" size={14} /></button>
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              placeholder="Subkategori baru…"
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              style={{ flex: 1, padding: '8px 10px', borderRadius: 10, border: '1.5px solid var(--line)', fontSize: 13 }}
            />
            <button
              className="btn btn-ghost"
              style={{ padding: '8px 14px', fontSize: 12.5 }}
              onClick={async () => {
                if (!newSub.trim()) return
                await actions.addSubcategory({ category_id: category.id, name: newSub.trim(), sort_order: subcategories.length + 1 })
                setNewSub('')
              }}
            >Tambah</button>
          </div>
        </div>
      )}
    </div>
  )
}

function NewCategoryModal({ type, onClose, onSave, nextSort }) {
  const [name, setName] = useState('')
  const [icon, setIcon] = useState(EMOJI_CHOICES[0])
  const [color, setColor] = useState(COLOR_CHOICES[0])
  const [isAllocation, setIsAllocation] = useState(false)
  const [saving, setSaving] = useState(false)
  const [jar, setJar] = useState(isBothOn() ? 'want' : '')

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Kategori {type === 'expense' ? 'Pengeluaran' : 'Pemasukan'} Baru</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="close" /></button>
        </div>
        <div className="field">
          <label>Nama Kategori</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="mis. Langganan" />
        </div>
        <div className="field">
          <label>Ikon</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {EMOJI_CHOICES.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setIcon(e)}
                style={{
                  width: 36, height: 36, borderRadius: 10, fontSize: 17,
                  border: icon === e ? '2px solid var(--primary)' : '2px solid var(--line)',
                  background: icon === e ? 'var(--primary-soft)' : 'var(--tint)',
                }}
              >{e}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <label>Warna</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {COLOR_CHOICES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{
                  width: 30, height: 30, borderRadius: '50%', background: c,
                  border: color === c ? '3px solid var(--ink)' : '3px solid transparent',
                }}
              />
            ))}
          </div>
        </div>
        {type === 'expense' && jar && !isAllocation && <div className="field"><label htmlFor="nj">Kantong</label><select id="nj" value={jar} onChange={(e) => setJar(e.target.value)}><option value="need">Kebutuhan (50%)</option><option value="want">Keinginan (30%)</option></select></div>}
        {type === 'expense' && (
          <div className="field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" id="isalloc" checked={isAllocation} onChange={(e) => setIsAllocation(e.target.checked)} style={{ width: 'auto' }} />
            <label htmlFor="isalloc" style={{ margin: 0 }}>Tandai sebagai Alokasi (Tabungan/Investasi)</label>
          </div>
        )}
        <button
          className="btn btn-primary"
          disabled={saving || !name.trim()}
          onClick={async () => {
            setSaving(true)
            try {
              await onSave({ name: name.trim(), type, icon, color, is_allocation: isAllocation, has_subcategory: false, sort_order: nextSort, ...(jar && type === 'expense' && !isAllocation ? { jar } : {}) })
              onClose()
            } finally {
              setSaving(false)
            }
          }}
        >{saving ? 'Menyimpan…' : 'Simpan Kategori'}</button>
      </div>
    </div>
  )
}
