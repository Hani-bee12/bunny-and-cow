import Icon from './Icon'
import { Fragment, useMemo, useState } from 'react'
import { isoOf } from '../lib/chatParser'
import { formatRupiah } from '../lib/format'
import { getPerson, isSolo, whoOptions } from '../config/people'

export default function TransactionHistory({ transactions, categories, subcategories, wallets, year, month, onEdit, initialFilters }) {
  const [typeFilter, setTypeFilter] = useState(initialFilters?.type || 'all')
  const [catFilter, setCatFilter] = useState('all')
  const [walletFilter, setWalletFilter] = useState('all')
  const [kindFilter, setKindFilter] = useState(initialFilters?.kind || 'all') // all | consumptive | allocation
  const [personFilter, setPersonFilter] = useState(initialFilters?.person || 'all')
  const [searchQuery, setSearchQuery] = useState('')

  const catMap = useMemo(() => {
    const m = {}
    categories.forEach((c) => { m[c.id] = c })
    return m
  }, [categories])

  const subMap = useMemo(() => {
    const m = {}
    subcategories.forEach((s) => { m[s.id] = s })
    return m
  }, [subcategories])

  const walletMap = useMemo(() => {
    const m = {}
    wallets.forEach((w) => { m[w.id] = w })
    return m
  }, [wallets])

  const filtered = useMemo(() => {
    return transactions
      .filter((t) => {
        const d = new Date(t.date)
        if (d.getFullYear() !== year || d.getMonth() !== month) return false
        if (typeFilter !== 'all' && t.type !== typeFilter) return false
        if (catFilter !== 'all' && t.category_id !== catFilter) return false
        if (walletFilter !== 'all' && t.wallet_id !== walletFilter) return false
        if (personFilter !== 'all' && t.person !== personFilter && !(t.person === 'both')) return false
        if (personFilter === 'both' && t.person !== 'both') return false
        const cat = catMap[t.category_id]
        if (kindFilter === 'allocation' && !cat?.is_allocation) return false
        if (kindFilter === 'consumptive' && (cat?.is_allocation || t.type === 'income')) return false
        if (searchQuery.trim()) {
          const sub = subMap[t.subcategory_id]
          const haystack = `${t.note || ''} ${cat?.name || ''} ${sub?.name || ''}`.toLowerCase()
          if (!haystack.includes(searchQuery.trim().toLowerCase())) return false
        }
        return true
      })
  }, [transactions, year, month, typeFilter, catFilter, walletFilter, kindFilter, personFilter, searchQuery, catMap, subMap])

  const relevantCategories = categories.filter((c) => typeFilter === 'all' || c.type === typeFilter)

  const half = (t) => t.person === 'both' && personFilter !== 'all' && personFilter !== 'both'
  const daySum = {}
  for (const t of filtered) daySum[t.date] = (daySum[t.date] || 0) + ((t.type === 'income' ? 1 : -1) * Number(t.amount)) / (half(t) ? 2 : 1)
  const signed = (n) => `${n < 0 ? '-' : '+'}${formatRupiah(Math.abs(n))}`
  const dayName = (d) => { const a = new Date(); const b = new Date(a); b.setDate(b.getDate() - 1); const x = new Date(`${d}T00:00`); return d === isoOf(a) ? 'Hari ini' : d === isoOf(b) ? 'Kemarin' : x.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }) }
  return (
    <div>
      <div className="search-box">
        <Icon name="search" size={20} />
        <input
          type="text"
          placeholder="Cari catatan atau kategori… mis. 'dokter'"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button className="search-clear" onClick={() => setSearchQuery('')} aria-label="Hapus pencarian"><Icon name="close" size={16} /></button>
        )}
      </div>

      <div className="filter-row">
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setCatFilter('all') }}>
          <option value="all">Semua Tipe</option>
          <option value="expense">Pengeluaran</option>
          <option value="income">Pemasukan</option>
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="all">Semua Kategori</option>
          {relevantCategories.map((c) => (
            <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
          ))}
        </select>
        <select value={walletFilter} onChange={(e) => setWalletFilter(e.target.value)}>
          <option value="all">Semua Dompet</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>{w.icon} {w.name}</option>
          ))}
        </select>
        <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
          <option value="all">Konsumtif + Alokasi</option>
          <option value="consumptive">Konsumtif saja</option>
          <option value="allocation">Alokasi saja</option>
        </select>
        {!isSolo() && <select value={personFilter} onChange={(e) => setPersonFilter(e.target.value)}>
          <option value="all">Bunny &amp; Cow</option>
          {whoOptions().map((p) => (
            <option key={p.id} value={p.id}>{p.icon} {p.name}</option>
          ))}
        </select>}
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            
            <p>{searchQuery ? `Gak ketemu transaksi dengan kata "${searchQuery}"` : 'Belum ada transaksi yang cocok. Yuk mulai catat!'}</p>
          </div>
        ) : (
          filtered.map((t, i) => {
            const first = i === 0 || filtered[i - 1].date !== t.date
            const cat = catMap[t.category_id]
            const sub = subMap[t.subcategory_id]
            const wallet = walletMap[t.wallet_id]
            const person = getPerson(t.person)
            return (
              <Fragment key={t.id}>
              {first && <div className="day-head"><b>{dayName(t.date)}</b><span className="num">{signed(daySum[t.date])}</span></div>}
              <div className="tx-item">
                <span className="cat-icon">{cat?.icon || '✨'}</span>
                <div className="tx-info">
                  <div className="tx-title">
                    {cat?.name || 'Tanpa kategori'}
                    {sub ? ` · ${sub.name}` : ''}
                    {cat?.is_allocation && <span className="chip" style={{ background: 'var(--alloc-soft)', color: 'var(--alloc)', marginLeft: 6, fontSize: 10.5, padding: '2px 8px' }}>Alokasi</span>}
                    {person && !isSolo() && (
                      <span className="person-chip" style={{ background: person.color, marginLeft: 6 }}>
                        {person.name}
                      </span>
                    )}
                  </div>
                  <div className="tx-meta">
                    <span>{wallet?.icon} {wallet?.name}</span>
                    {t.note && <span>{t.note}</span>}
                    {t.pending && <span className="wait"><Icon name="cloud" size={14} /> {t.gagal ? `Ditolak: ${t.gagal}` : 'Menunggu internet'}</span>}
                    {half(t) && <span>Setengah dari {formatRupiah(t.amount)}</span>}
                  </div>
                </div>
                <div className={'tx-amount ' + t.type}>
                  {t.type === 'income' ? '+' : '-'}{formatRupiah(half(t) ? t.amount / 2 : t.amount)}
                </div>
                <div className="tx-actions">
                  <button className="icon-btn" onClick={() => onEdit(t)} aria-label="Edit"><Icon name="pencil" size={18} /></button>
                </div>
              </div>
              </Fragment>
            )
          })
        )}
      </div>
    </div>
  )
}
