import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { ask, DEMO } from '../lib/ask'
import Icon from '../components/Icon'
import Sprite from '../world/Sprite'
import Sheet from '../components/Sheet'
import { getPerson, PEOPLE } from '../config/people'
import { play } from '../lib/sound'
import { PinPad } from './Gate'
import Terima from './Terima'
import { invite, inviteUrl, spaced } from './undang'
import { clearPin, hasPin, savePin, tryPin } from './pin'

export default function Akun({ auth, pending }) {
  const [pin, setPin] = useState(hasPin()); const [step, setStep] = useState(null) // {k:'new'|'again'|'off', first}
  const [info, setInfo] = useState(null); const [msg, setMsg] = useState(''); const [enter, setEnter] = useState(!!invite()); const [copied, setCopied] = useState(false)
  const load = () => supabase.rpc('info_keluarga').then(({ data }) => setInfo(data))
  useEffect(() => { if (DEMO) setInfo({ kode: 'CONTOH123456', anggota: [{ person: 'piggy', email: 'bunny@contoh.id' }] }); else if (auth.s === 'in') load() }, [auth.s, auth.me?.anggota])
  if (auth.s === 'open') return <div className="card notice"><Icon name="warn" size={26} /><div><b>Login belum aktif</b><p>Aplikasi ini masih memakai database lama. Pindahkan ke database baru di Netlify, bagian Environment variables. Sebelum itu, siapa pun yang tahu link-nya bisa membuka data ini.</p></div></div>
  const me = getPerson(auth.me.person); const other = PEOPLE.find((p) => p.id !== me.id)
  const mate = info?.anggota?.find((a) => a.person === other.id)
  const act = async (fn, args, text, yes) => { if (!(await ask(text, yes))) return; const { error } = await supabase.rpc(fn, args); setMsg(error?.message || ''); if (!error) { await auth.check(); load() } }
  const share = async () => {
    const url = inviteUrl(info.kode); const text = 'Yuk catat keuangan bareng di Bunny & Cow. Buat akunmu sendiri lewat tautan ini, nanti langsung terhubung.'
    if (navigator.share) { try { await navigator.share({ title: 'Bunny & Cow', text, url }); return } catch (e) { if (e.name === 'AbortError') return } }
    try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); play('coin'); setTimeout(() => setCopied(false), 2000) } catch { setMsg(url) }
  }
  return (
    <div>
      <div className="card who-card"><Sprite id={me.id} size={64} face={false} /><div><h3>{me.name}</h3><small>{auth.me.email}</small><small>Tetap masuk di HP ini sampai kamu menekan Keluar.</small></div></div>
      {mate ? (
        <div className="card who-card"><Sprite id={other.id} size={64} face={false} /><div><h3>{other.name}</h3><small>{mate.email}</small>
          <button className="link" onClick={() => act('lepas_akun', { p_person: other.id }, `Keluarkan ${mate.email}? Semua catatan bersama tetap di sini, dan ${other.name} tidak bisa membukanya lagi.`, 'Keluarkan')}>Keluarkan pasangan</button>
          <button className="link" onClick={() => act('keluar_rumah', {}, `Keluar dari catatan berdua? Semua catatan bersama tetap dipegang ${other.name}. Unduh cadangan dulu kalau perlu.`, 'Keluar')}>Pisahkan akunku</button></div></div>
      ) : (
        <div className="card invite">
          <div className="meet"><Sprite id={me.id} size={58} face={false} /><span className="invite-heart"><Icon name="heart" size={26} /></span><Sprite id={other.id} size={58} face={false} className="faded" /></div>
          <h3>Ajak pasangan</h3><p className="muted">Dia buat akun sendiri lewat tautanmu, lalu jadi {other.name}. Sesudah itu catatan kalian jadi satu.</p>
          <button className="btn btn-primary" disabled={!info} onClick={share}><Icon name={copied ? 'check' : 'send'} size={18} />{copied ? 'Tautan tersalin' : 'Kirim undangan'}</button>
          <small>atau kasih kodenya</small><b className="kode">{info ? spaced(info.kode) : '…'}</b>
          {!DEMO && <button className="link" onClick={() => setEnter(true)}>Aku punya kode undangan</button>}
        </div>
      )}
      {msg && <p className="form-err">{msg}</p>}
      <div className="card">
        <label className="switch light"><span><b>Kunci dengan PIN</b><small>Diminta saat aplikasi dibuka atau ditinggal lebih dari semenit. Berlaku di HP ini saja.</small></span><input type="checkbox" checked={pin} onChange={() => setStep({ k: pin ? 'off' : 'new' })} /><i /></label>
      </div>
      <button className="btn btn-danger" disabled={DEMO} onClick={async () => { if (await ask(pending ? `Ada ${pending} catatan yang belum terkirim dan akan hilang. Tetap keluar?` : 'Keluar dari akun di HP ini?', 'Keluar')) auth.logout() }}>Keluar dari HP ini</button>
      {enter && !mate && auth.s === 'in' && !DEMO && <Sheet title="Terima undangan" onClose={() => setEnter(false)}><Terima auth={auth} pending={pending} onCancel={() => setEnter(false)} /></Sheet>}
      {step && <Sheet title="PIN" onClose={() => setStep(null)}>
        <PinPad key={step.k} title={step.k === 'off' ? 'Masukkan PIN sekarang' : step.k === 'new' ? 'Buat PIN 4 angka' : 'Ulangi PIN'} hint={step.k === 'new' ? 'Jangan pakai PIN ATM.' : ' '} onDone={async (p) => {
          if (step.k === 'new') { setStep({ k: 'again', first: p }); return true }
          if (step.k === 'again') { if (p !== step.first) return false; await savePin(p); setPin(true); setStep(null); return true }
          if (!(await tryPin(p))) return false
          clearPin(); setPin(false); setStep(null); return true
        }} />
      </Sheet>}
    </div>
  )
}
