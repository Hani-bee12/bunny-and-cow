import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './supabaseClient'
import { DEMO } from './ask'
import { box, isNetError, uuid } from './net'
import { setBothOn } from '../config/people'

// Supabase memberi paling banyak 1000 baris sekali ambil, jadi transaksi dibaca bertahap.
async function allTransactions() {
  const step = 1000
  const rows = []
  for (let from = 0; ; from += step) {
    const { data, error } = await supabase.from('transactions').select('*').order('date', { ascending: false }).order('created_at', { ascending: false }).order('id').range(from, from + step - 1)
    if (error) return { data: null, error }
    rows.push(...data)
    if (data.length < step) return { data: rows, error: null }
  }
}

const CORE = { wallets: ['created_at', true], categories: ['sort_order', true], subcategories: ['sort_order', true], starting_balances: ['id', true], goals: ['created_at', true] }
const V3 = { bills: ['due_day', true], transfers: ['date', false], inbox: ['created_at', false] }
const V4 = { assets: ['created_at', true], debts: ['created_at', true], settings: ['key', true] }
const EMPTY = Object.fromEntries(['transactions', ...Object.keys({ ...CORE, ...V3, ...V4 })].map((k) => [k, []]))
export const CACHE = 'bc_cache'
export const QUEUE = 'bc_antre'
const OFFLINE = 'Lagi offline. Yang bisa disimpan tanpa internet hanya transaksi baru.'

const load = async (spec) => {
  const names = Object.keys(spec)
  const res = await Promise.all(names.map((n) => supabase.from(n).select('*').order(spec[n][0], { ascending: spec[n][1] })))
  return { error: res.find((r) => r.error)?.error || null, rows: Object.fromEntries(names.map((n, i) => [n, res[i].data || []])) }
}

export function useAppData() {
  const first = useRef(DEMO ? null : box.get(CACHE, null)).current
  const [db, setDb] = useState(() => ({ ...EMPTY, ...first?.db }))
  const [ver, setVer] = useState(() => first?.ver || { v3: true, v4: true })
  const [queue, setQueueState] = useState(() => (DEMO ? [] : box.get(QUEUE, [])))
  const [loading, setLoading] = useState(!first)
  const [offline, setOffline] = useState(false)
  const [error, setError] = useState(null)
  const q = useRef(queue)
  const busy = useRef(null)
  setBothOn(ver.v4)

  const setQueue = useCallback((next) => { q.current = next; setQueueState(next); if (!DEMO) box.set(QUEUE, next) }, [])

  // Kirim catatan yang dibuat saat offline. Id dibuat di HP, jadi tidak mungkin dobel.
  const flush = useCallback(async () => {
    for (const row of [...q.current]) {
      const { gagal: _g, ...clean } = row
      const { error: e } = await supabase.from('transactions').upsert(clean, { onConflict: 'id', ignoreDuplicates: true })
      if (e && isNetError(e)) return
      setQueue(e ? q.current.map((x) => (x.id === row.id ? { ...x, gagal: e.message } : x)) : q.current.filter((x) => x.id !== row.id))
    }
  }, [setQueue])

  const refresh = useCallback(async () => {
    if (busy.current) await busy.current
    const job = (async () => {
      setError(null)
      if (q.current.length) await flush()
      const [core, tx] = await Promise.all([load(CORE), allTransactions()])
      const bad = core.error || tx.error
      if (bad) {
        if (isNetError(bad) && box.get(CACHE, null)) setOffline(true)
        else setError(bad.message || 'Gagal memuat data')
        setLoading(false)
        return
      }
      const [a, b] = await Promise.all([load(V3), load(V4)])
      if (isNetError(a.error) || isNetError(b.error)) { setOffline(true); setLoading(false); return }
      const next = { ...core.rows, transactions: tx.data, ...a.rows, ...b.rows }
      const v = { v3: !a.error, v4: !b.error }
      setDb(next); setVer(v); setOffline(false); setLoading(false)
      if (!DEMO) box.set(CACHE, { db: next, ver: v, at: Date.now() })
    })()
    busy.current = job
    try { await job } catch (e) { setError(e.message || 'Gagal memuat data'); setLoading(false) } finally { busy.current = null }
  }, [flush])

  useEffect(() => {
    refresh()
    window.addEventListener('online', refresh)
    return () => window.removeEventListener('online', refresh)
  }, [refresh])

  const act = useMemo(() => {
    const run = async (query) => {
      const { error: e } = await query
      if (e) throw isNetError(e) ? new Error(OFFLINE) : e
      await refresh()
    }
    const crud = (t) => [(p) => run(supabase.from(t).insert(p)), (id, p) => run(supabase.from(t).update(p).eq('id', id)), (id) => run(supabase.from(t).delete().eq('id', id))]
    const [addWallet, updateWallet, deleteWallet] = crud('wallets')
    const [addCategory, updateCategory, deleteCategory] = crud('categories')
    const [addSubcategory, , deleteSubcategory] = crud('subcategories')
    const [addBill, updateBill, deleteBill] = crud('bills')
    const [addTransfer, , deleteTransfer] = crud('transfers')
    const [addAsset, updateAsset, deleteAsset] = crud('assets')
    const [addDebt, updateDebt, deleteDebt] = crud('debts')
    const [, updateGoal, deleteGoal] = crud('goals')
    const [, updTx, delTx] = crud('transactions')
    const [, , deleteInbox] = crud('inbox')
    return {
      addWallet, updateWallet, deleteWallet, addCategory, updateCategory, deleteCategory, addSubcategory, deleteSubcategory,
      addBill, updateBill, deleteBill, addTransfer, deleteTransfer, addAsset, updateAsset, deleteAsset, addDebt, updateDebt, deleteDebt, updateGoal, deleteGoal, deleteInbox,
      addGoal: (p) => run(supabase.from('goals').insert({ ...p, current_amount: p.starting_amount || 0 })),
      setStartingBalance: (id, amount) => run(supabase.from('starting_balances').upsert({ category_id: id, amount, updated_at: new Date().toISOString() }, { onConflict: 'category_id' })),
      // Mengembalikan true kalau hanya tersimpan di HP dan menunggu internet
      addTransaction: async (payload) => {
        const at = new Date().toISOString()
        const rows = [].concat(payload).map((r) => ({ id: uuid(), created_at: at, ...r }))
        const { error: e } = await supabase.from('transactions').insert(rows)
        if (!e) { await refresh(); return false }
        if (!isNetError(e)) throw e
        setQueue([...rows, ...q.current]); setOffline(true)
        return true
      },
      updateTransaction: async (id, p) => (q.current.some((x) => x.id === id) ? setQueue(q.current.map((x) => (x.id === id ? { ...x, ...p, gagal: undefined } : x))) : updTx(id, p)),
      deleteTransaction: async (id) => (q.current.some((x) => x.id === id) ? setQueue(q.current.filter((x) => x.id !== id)) : delTx(id)),
      // Pasang hasil Racik Budget sekaligus, baru data dibaca ulang
      applyPlan: async (rows, plan, goal) => {
        const must = async (query) => { const { error: e } = await query; if (e) throw isNetError(e) ? new Error(OFFLINE) : e }
        if (ver.v4) await must(supabase.from('settings').upsert({ key: 'budget', value: plan, updated_at: new Date().toISOString() }, { onConflict: box.get('bc_saya', {})?.rumah ? 'household_id,key' : 'key' }))
        else box.set('bc_rencana', plan)
        await Promise.all(rows.map(({ id, ...p }) => must(supabase.from('categories').update(p).eq('id', id))))
        if (goal) await must(supabase.from('goals').insert(goal))
        await refresh()
      },
      restore: async (tables) => {
        for (const t of ['wallets', 'categories', 'subcategories', 'bills', 'debts', 'transactions', 'transfers', 'starting_balances', 'goals', 'assets', 'settings']) {
          const rows = tables[t] || []
          for (let i = 0; i < rows.length; i += 400) {
            const part = rows.slice(i, i + 400).map((r) => { const { household_id: _h, ...x } = r; if (t === 'starting_balances') delete x.id; return x })
            const { error: e } = await supabase.from(t).upsert(part, { onConflict: t === 'starting_balances' ? 'category_id' : t === 'settings' ? (box.get('bc_saya', {})?.rumah ? 'household_id,key' : 'key') : 'id' })
            if (e) throw new Error(`${t}: ${isNetError(e) ? OFFLINE : e.message}`)
          }
        }
        await refresh()
      },
    }
  }, [refresh, setQueue, ver.v4])

  const addGoalContribution = async (id, amount) => {
    const g = db.goals.find((x) => x.id === id)
    if (g) await act.updateGoal(id, { current_amount: Number(g.current_amount) + Number(amount) })
  }
  const transactions = useMemo(() => {
    if (!queue.length) return db.transactions
    const have = new Set(db.transactions.map((t) => t.id))
    return [...queue.filter((t) => !have.has(t.id)).map((t) => ({ ...t, pending: true })), ...db.transactions].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  }, [db.transactions, queue])

  return { ...db, transactions, startingBalances: db.starting_balances, ...ver, queue, offline, loading, error, refresh, ...act, addGoalContribution }
}
