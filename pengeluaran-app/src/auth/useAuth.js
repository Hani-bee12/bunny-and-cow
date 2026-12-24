import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { DEMO } from '../lib/ask'
import { box, isNetError } from '../lib/net'
import { CACHE, QUEUE } from '../lib/useAppData'

const ME = 'bc_saya'
export const PIN = 'bc_pin'
export const siteUrl = () => window.location.origin + window.location.pathname

// Status: load | out | join | newpass | offline | open (database lama tanpa login) | in
// Login cukup sekali: sesinya disimpan di HP dan diperpanjang sendiri.
export function useAuth() {
  const [st, setSt] = useState(() => {
    if (DEMO) return { s: 'in', me: { person: 'piggy', email: 'contoh', rumah: 'demo', anggota: 2 } }
    const me = box.get(ME, null)
    return me ? { s: 'in', me } : { s: 'load' }
  })
  const recovering = useRef(false)

  const check = useCallback(async () => {
    if (DEMO || recovering.current) return
    const { data: { session }, error: sesi } = await supabase.auth.getSession()
    if (sesi && !session && isNetError(sesi)) return setSt((x) => (x.s === 'in' ? x : { s: 'offline' }))
    const { data, error } = await supabase.rpc('saya')
    if (error) {
      if (error.code === 'PGRST202') return setSt({ s: 'open' })
      if (isNetError(error)) return setSt((x) => (x.s === 'in' ? x : { s: 'offline' }))
      if (session) return setSt((x) => (x.s === 'in' ? x : { s: 'offline', msg: error.message }))
    }
    if (!session) { box.del(ME, CACHE); return setSt({ s: 'out' }) }
    if (!data) return setSt({ s: 'join', email: session.user.email })
    const me = { person: data.person, email: session.user.email, rumah: data.rumah, anggota: data.anggota, plan: data.plan }
    const old = box.get(ME, null)
    if (old?.person !== me.person) try { localStorage.setItem('bc_person', me.person) } catch { /* abaikan */ }
    if (old && old.rumah !== me.rumah) box.del(CACHE) // pindah rumah: salinan lama tidak dipakai lagi
    box.set(ME, me)
    return setSt((x) => (x.s === 'in' && JSON.stringify(x.me) === JSON.stringify(me) ? x : { s: 'in', me }))
  }, [])

  useEffect(() => {
    if (DEMO) return undefined
    check()
    window.addEventListener('online', check)
    const { data } = supabase.auth.onAuthStateChange((ev) => {
      if (ev === 'PASSWORD_RECOVERY') { recovering.current = true; setSt({ s: 'newpass' }) }
      if (ev === 'SIGNED_OUT') setTimeout(check)
    })
    return () => { window.removeEventListener('online', check); data.subscription.unsubscribe() }
  }, [check])

  const logout = async () => {
    await supabase.auth.signOut({ scope: 'local' })
    box.del(ME, CACHE, QUEUE, PIN)
    recovering.current = false
    setSt({ s: 'out' })
  }
  return { ...st, check: () => { recovering.current = false; return check() }, logout }
}
