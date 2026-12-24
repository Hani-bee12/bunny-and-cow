import { box } from '../lib/net'
import { PIN } from './useAuth'

// PIN = kunci layar di HP ini saja. Yang disimpan hasil acakannya, bukan angkanya.
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
async function hash(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 210000 }, key, 256))
}
export const hasPin = () => !!box.get(PIN, null)
export async function savePin(pin) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); box.set(PIN, { salt, h: await hash(pin, salt), miss: 0 }) }
export const clearPin = () => box.del(PIN)
export const waitLeft = () => Math.max(0, Math.ceil(((box.get(PIN, {}).until || 0) - Date.now()) / 1000))
export async function tryPin(pin) {
  const p = box.get(PIN, null)
  if (!p) return true
  if (waitLeft()) return false
  const ok = (await hash(pin, p.salt)) === p.h
  const miss = ok ? 0 : (p.miss || 0) + 1
  box.set(PIN, { ...p, miss, until: miss >= 5 ? Date.now() + 30000 * (miss - 4) : 0 })
  return ok
}
