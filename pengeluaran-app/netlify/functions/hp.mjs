// Pintu masuk notif bank dari HP: /hp/KUNCI. Menerima teks dalam bentuk apa pun (JSON, form, teks polos),
// lalu meneruskannya ke kotak notif. Hanya bisa menambah, tidak bisa membaca data apa pun.
const say = (t, status = 200) => new Response(t, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } })
const strings = (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : typeof v === 'number' ? [String(v)] : [])

export async function readText(req) {
  const type = req.headers.get('content-type') || ''
  if (/^image\//i.test(type)) return null
  if (/multipart|x-www-form-urlencoded/i.test(type)) return [...(await req.formData()).values()].filter((x) => typeof x === 'string').join('\n')
  const raw = await req.text()
  try { return strings(JSON.parse(raw)).join('\n') } catch { return raw }
}

export default async (req) => {
  const u = new URL(req.url)
  const kunci = u.searchParams.get('k') || u.pathname.split('/').filter(Boolean).at(-1) || ''
  const base = (process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, ''); const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!base || !key) return say('Server Bunny & Cow belum diatur.', 500)
  if (!/^[a-f0-9]{32}$/i.test(kunci)) return say('Alamatnya kurang lengkap. Salin ulang dari aplikasi, ya.')
  const test = req.method !== 'POST'
  const text = test ? 'tes sambungan' : await readText(req)
  if (text === null) return say('Yang terkirim masih gambar. Tambahkan aksi Extract Text from Image dulu.')
  if (!text.trim()) return say('Teksnya kosong. Cek lagi isi kolom teks di Shortcuts.')
  const r = await fetch(`${base}/rest/v1/rpc/catat_notif`, { method: 'POST', headers: { apikey: key, 'x-kunci': kunci, 'Content-Type': 'text/plain' }, body: text.slice(0, 6000) })
  const out = await r.json().catch(() => null)
  if (!r.ok) return say(out?.code === '42501' ? 'Alamat ini sudah tidak berlaku. Salin yang baru dari aplikasi.' : 'Belum bisa dicatat. Coba lagi sebentar.')
  if (test) return say('Tersambung! Alamat ini siap dipakai.')
  return say({ masuk: 'Masuk! Buka Bunny & Cow untuk menyimpan.', dobel: 'Yang ini sudah masuk tadi.', rahasia: 'Dilewati karena berisi OTP atau password.', 'tanpa nominal': 'Tidak ada nominal Rp di teks ini.', penuh: 'Kotak notif penuh. Rapikan dulu di aplikasi.' }[out] || 'Terkirim.')
}
