export const uuid = () => globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16))
// Gagal karena tidak ada internet, bukan karena ditolak server.
export const isNetError = (e) => !!e && (e.name === 'AuthRetryableFetchError' || !e.code) && (/fetch|network|load failed|timeout|connection/i.test(e.message || '') || navigator.onLine === false)
export const box = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } },
  del: (...ks) => { try { ks.forEach((k) => localStorage.removeItem(k)) } catch { /* abaikan */ } },
}
