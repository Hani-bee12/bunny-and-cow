import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { ask, DEMO } from '../lib/ask'
import Icon from '../components/Icon'
import Sprite from '../world/Sprite'
import Sheet from '../components/Sheet'
import { getPerson, PEOPLE } from '../config/people'
import { PinPad } from './Gate'
import { clearPin, hasPin, savePin, tryPin } from './pin'

export default function Akun({ auth, pending }) {
  const [pin, setPin] = useState(hasPin()); const [step, setStep] = useState(null) // {k:'new'|'again'|'off', first}
  const [info, setInfo] = useState(null); const [msg, setMsg] = useState('')
  const load = () => supabase.rpc('info_keluarga').then(({ data }) => setInfo(data))
  useEffect(() => { if (DEMO) setInfo({ kode: 'CONTOH123456', anggota: [{ person: 'piggy', email: 'bunny@contoh.id' }] }); else if (auth.s === 'in') load() }, [auth.s])
  if (auth.s === 'open') return <div className="card notice"><Icon name="warn" size={26} /><div><b>Login belum aktif</b><p>Jalankan <code>supabase/migration_v4_login_utang_aset.sql</code> di SQL Editor. Sebelum itu, siapa pun yang tahu link-nya bisa membuka data ini.</p></div></div>
  const me = getPerson(auth.me.person)
  const other = PEOPLE.find((p) => p.id !== me.id)
  const mate = info?.anggota?.find((a) => a.person === other.id)
  return (
    <div>
      <div className="card who-card"><Sprite id={me.id} size={64} face={false} /><div><h3>{me.name}</h3><small>{auth.me.email}</small><small>HP ini tetap masuk sampai kamu menekan Keluar.</small></div></div>
      <div className="card who-card"><Sprite id={other.id} size={64} face={false} className={mate ? '' : 'faded'} /><div><h3>{other.name}</h3>
        {mate ? <><small>{mate.email}</small><button className="link" onClick={async () => { if (await ask(`Keluarkan akun ${mate.email}? Kode gabung dan kunci notif ikut diganti.`, 'Keluarkan')) { const { error } = await supabase.rpc('lepas_akun', { p_person: other.id }); setMsg(error?.message || ''); load() } }}>Ganti akun</button></>
          : <><small>Belum bergabung. Minta {other.name} buat akun, lalu masukkan kode ini:</small><b className="kode">{info?.kode?.replace(/(.{4})(?=.)/g, '$1 ') || '…'}</b></>}
        {msg && <p className="form-err">{msg}</p>}</div></div>
      <div className="card">
        <label className="switch light"><span><b>Kunci dengan PIN</b><small>Diminta saat aplikasi dibuka atau ditinggal lebih dari semenit. Berlaku di HP ini saja.</small></span><input type="checkbox" checked={pin} onChange={() => setStep({ k: pin ? 'off' : 'new' })} /><i /></label>
      </div>
      <button className="btn btn-danger" disabled={DEMO} onClick={async () => { if (await ask(pending ? `Ada ${pending} catatan yang belum terkirim dan akan hilang. Tetap keluar?` : 'Keluar dari akun di HP ini?', 'Keluar')) auth.logout() }}>Keluar dari HP ini</button>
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
