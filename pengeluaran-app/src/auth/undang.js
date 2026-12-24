import { siteUrl } from './useAuth'

// Tautan undangan: ?undang=KODE. Disimpan dulu karena orangnya mungkin baru mau membuat akun.
const KEY = 'bc_undang'
export function takeInvite() {
  const q = new URLSearchParams(window.location.search); const k = q.get('undang')
  if (!k) return
  try { localStorage.setItem(KEY, k.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 20)) } catch { /* abaikan */ }
  q.delete('undang'); const s = q.toString()
  window.history.replaceState(null, '', window.location.pathname + (s ? `?${s}` : '') + window.location.hash)
}
export const invite = () => { try { return localStorage.getItem(KEY) || '' } catch { return '' } }
export const dropInvite = () => { try { localStorage.removeItem(KEY) } catch { /* abaikan */ } }
export const inviteUrl = (kode) => `${siteUrl()}?undang=${kode}`
export const spaced = (k) => (k || '').replace(/(.{4})(?=.)/g, '$1 ')
