import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import World from '../world/World'
import Sprite from '../world/Sprite'
import Icon from '../components/Icon'
import { PEOPLE } from '../config/people'
import { savedThemeId } from '../theme/themes'
import { isNetError } from '../lib/net'
import { play, buzz, celebrate } from '../lib/sound'
import { siteUrl } from './useAuth'
import { hasPin, tryPin, waitLeft } from './pin'
import { ask } from '../lib/ask'

const id = (m) => (/invalid login/i.test(m) ? 'Email atau password-nya belum cocok.' : /not confirmed/i.test(m) ? 'Emailnya belum dikonfirmasi. Buka email dari Supabase, lalu tekan tautannya.' : /already registered/i.test(m) ? 'Email ini sudah punya akun. Pilih Masuk.' : /rate limit|only request this/i.test(m) ? 'Terlalu sering mencoba. Tunggu sebentar, lalu coba lagi.' : /password.*(characters|weak|short)/i.test(m) ? 'Password minimal 8 karakter.' : m)

function Frame({ title, children }) {
  return (
    <div className="gate">
      <div className="gate-world"><World theme={savedThemeId()} getLine={(w) => (w === 'cow' ? 'Halo! Masuk dulu, ya.' : 'Cukup sekali login di HP ini.')} onTap={play} flowers={6} /></div>
      <div className="gate-box"><div className="gate-brand"><Sprite id="piggy" size={34} /><Sprite id="cow" size={34} /><span>Bunny &amp; Cow</span></div><h1>{title}</h1>{children}</div>
    </div>
  )
}

function Login() {
  const [mode, setMode] = useState('in') // in | up | lupa
  const [email, setEmail] = useState(''); const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(null)
  const go = async (e) => {
    e.preventDefault(); setMsg(null)
    if (mode === 'up' && pw.length < 8) return setMsg({ bad: true, t: 'Password minimal 8 karakter.' })
    setBusy(true)
    const mail = email.trim()
    const { data, error } = mode === 'in' ? await supabase.auth.signInWithPassword({ email: mail, password: pw })
      : mode === 'up' ? await supabase.auth.signUp({ email: mail, password: pw, options: { emailRedirectTo: siteUrl() } })
        : await supabase.auth.resetPasswordForEmail(mail, { redirectTo: siteUrl() })
    setBusy(false)
    if (error) { play('oops'); return setMsg({ bad: true, t: isNetError(error) ? 'Butuh internet untuk masuk pertama kali.' : id(error.message) }) }
    if (mode === 'lupa') return setMsg({ t: 'Kalau email itu terdaftar, tautan ganti password sudah dikirim.' })
    if (!data.session) { setMode('in'); return setMsg({ t: 'Cek email kamu dan tekan tautan konfirmasinya. Setelah itu masuk di sini.' }) }
    window.dispatchEvent(new Event('bc:masuk'))
    return undefined
  }
  return (
    <Frame title={mode === 'in' ? 'Masuk' : mode === 'up' ? 'Buat akun' : 'Lupa password'}>
      <form onSubmit={go}>
        <div className="field"><label htmlFor="em">Email</label><input id="em" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {mode !== 'lupa' && <div className="field"><label htmlFor="pw">Password</label><div className="pw"><input id="pw" type={show ? 'text' : 'password'} required autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} /><button type="button" onClick={() => setShow(!show)}>{show ? 'Tutup' : 'Lihat'}</button></div></div>}
        {msg && <p className={msg.bad ? 'form-err' : 'gate-ok'} role="status">{msg.t}</p>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Sebentar…' : mode === 'in' ? 'Masuk' : mode === 'up' ? 'Buat akun' : 'Kirim tautan'}</button>
      </form>
      <div className="gate-links">
        {mode !== 'in' && <button onClick={() => { setMode('in'); setMsg(null) }}>Sudah punya akun</button>}
        {mode === 'in' && <button onClick={() => { setMode('up'); setMsg(null) }}>Buat akun baru</button>}
        {mode === 'in' && <button onClick={() => { setMode('lupa'); setMsg(null) }}>Lupa password</button>}
      </div>
    </Frame>
  )
}

function Join({ auth }) {
  const [who, setWho] = useState(''); const [kode, setKode] = useState('')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { error } = await supabase.rpc('gabung', { p_kode: kode, p_person: who })
    setBusy(false)
    if (error) { play('oops'); return setErr(error.message) }
    celebrate(); return auth.check()
  }
  return (
    <Frame title="Kamu yang mana?">
      <form onSubmit={go}>
        <div className="person-picker">{PEOPLE.map((p) => <button type="button" key={p.id} aria-pressed={who === p.id} className={`person-pick ${who === p.id ? 'active' : ''}`} style={who === p.id ? { background: p.color } : {}} onClick={() => { setWho(p.id); play('hop') }}><Sprite id={p.id} size={64} face={false} />{p.name}</button>)}</div>
        <div className="field" style={{ marginTop: 14 }}><label htmlFor="kd">Kode gabung</label><input id="kd" value={kode} autoCapitalize="characters" autoComplete="off" onChange={(e) => setKode(e.target.value.toUpperCase())} /><small>Muncul setelah SQL v4 dijalankan. Pasangan yang sudah masuk bisa melihatnya di Lainnya, Akun.</small></div>
        {err && <p className="form-err">{err}</p>}
        <button className="btn btn-primary" disabled={busy || !who || kode.length < 6}>{busy ? 'Sebentar…' : 'Gabung'}</button>
      </form>
      <div className="gate-links"><button onClick={auth.logout}>Pakai akun lain ({auth.email})</button></div>
    </Frame>
  )
}

function NewPass({ auth }) {
  const [pw, setPw] = useState(''); const [err, setErr] = useState('')
  const go = async (e) => { e.preventDefault(); if (pw.length < 8) return setErr('Password minimal 8 karakter.'); const { error } = await supabase.auth.updateUser({ password: pw }); return error ? setErr(id(error.message)) : auth.check() }
  return <Frame title="Password baru"><form onSubmit={go}><div className="field"><label htmlFor="np">Password baru</label><input id="np" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>{err && <p className="form-err">{err}</p>}<button className="btn btn-primary">Simpan</button></form></Frame>
}

export function PinPad({ title, hint, onDone, foot }) {
  const [v, setV] = useState(''); const [bad, setBad] = useState(false); const [busy, setBusy] = useState(false)
  const push = async (d) => {
    if (busy) return
    if (d === '<') return setV(v.slice(0, -1))
    const n = v + d; setV(n); setBad(false); buzz(8)
    if (n.length < 4) return
    setBusy(true)
    if (await onDone(n) === false) { setBad(true); play('oops'); buzz(60) }
    setV(''); setBusy(false)
  }
  useEffect(() => { const k = (e) => { if (/^\d$/.test(e.key)) push(e.key); if (e.key === 'Backspace') push('<') }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
  return (
    <div className={`pin ${bad ? 'bad' : ''}`}>
      <h1>{title}</h1><p role="status">{bad ? 'Belum cocok, coba lagi.' : hint}</p>
      <div className="pin-dots" aria-label={`${v.length} dari 4 angka`}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < v.length ? 'on' : ''} />)}</div>
      <div className="pin-keys">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'].map((k, i) => (k ? <button type="button" key={i} aria-label={k === '<' ? 'Hapus' : k} onClick={() => push(k)}>{k === '<' ? <Icon name="left" size={26} /> : k}</button> : <span key={i} />))}</div>
      {foot}
    </div>
  )
}

function Lock({ onOpen, onForgot }) {
  const [wait, setWait] = useState(waitLeft)
  useEffect(() => { const t = setInterval(() => setWait(waitLeft()), 1000); return () => clearInterval(t) }, [])
  return (
    <div className="lock"><div className="lock-duo"><Sprite id="piggy" size={64} face={false} className="hop" /><Sprite id="cow" size={64} face={false} className="hop b" /></div>
      <PinPad title="Masukkan PIN" hint={wait ? `Terlalu banyak salah. Tunggu ${wait} detik.` : 'Kunci layar di HP ini'} onDone={async (p) => { const ok = await tryPin(p); if (ok) { play('coin'); onOpen() } else setWait(waitLeft()); return ok }}
        foot={<button type="button" className="link" onClick={onForgot}>Lupa PIN</button>} />
    </div>
  )
}

// Penjaga pintu: login sekali, lalu PIN kalau dinyalakan.
export default function Gate({ auth, children }) {
  const [open, setOpen] = useState(() => !hasPin())
  const [been, setBeen] = useState(open)
  useEffect(() => {
    let left = 0
    const vis = () => { if (document.visibilityState === 'hidden') left = Date.now(); else if (left && hasPin() && Date.now() - left > 60000) setOpen(false) }
    const masuk = () => auth.check()
    document.addEventListener('visibilitychange', vis); window.addEventListener('bc:masuk', masuk)
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('bc:masuk', masuk) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (auth.s === 'load') return <div className="loading-wrap"><Sprite id="piggy" size={56} face={false} className="hop" /><Sprite id="cow" size={56} face={false} className="hop b" /><span>Bunny &amp; Cow lagi bangun…</span></div>
  if (auth.s === 'out') return <Login />
  if (auth.s === 'join') return <Join auth={auth} />
  if (auth.s === 'newpass') return <NewPass auth={auth} />
  if (auth.s === 'offline') return <Frame title="Belum tersambung"><p>{auth.msg || 'Butuh internet untuk membuka pertama kali.'}</p><button className="btn btn-primary" onClick={auth.check}>Coba lagi</button></Frame>
  const lock = !open && <Lock onOpen={() => { setOpen(true); setBeen(true) }} onForgot={async () => { if (await ask('Keluar dari akun di HP ini? Sesudah login lagi, PIN bisa dibuat baru. Catatan yang belum terkirim akan hilang.', 'Keluar')) { await auth.logout(); setOpen(true); setBeen(true) } }} />
  return <>{been && <div inert={!open}>{children}</div>}{lock}</>
}
