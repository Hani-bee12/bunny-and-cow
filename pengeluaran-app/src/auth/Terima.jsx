import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import Sprite from '../world/Sprite'
import { getPerson, PEOPLE } from '../config/people'
import { celebrate, play } from '../lib/sound'
import { dropInvite, invite, spaced } from './undang'

export function PickPerson({ value, onPick }) {
  return <div className="person-picker">{PEOPLE.map((p) => <button type="button" key={p.id} aria-pressed={value === p.id} className={`person-pick ${value === p.id ? 'active' : ''}`} style={value === p.id ? { background: p.color } : {}} onClick={() => { onPick(p.id); play('hop') }}><Sprite id={p.id} size={64} face={false} />{p.name}</button>)}</div>
}

// Masukkan kode, lihat jadi siapa, lalu bergabung.
export default function Terima({ auth, pending = 0, onCancel }) {
  const [kode, setKode] = useState(invite()); const [info, setInfo] = useState(null)
  const [who, setWho] = useState(''); const [bawa, setBawa] = useState(true)
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const look = async (k) => { setBusy(true); setErr(''); const { data, error } = await supabase.rpc('lihat_undangan', { p_kode: k }); setBusy(false); if (error) { play('oops'); return setErr(error.message) } play('trick'); return setInfo(data) }
  useEffect(() => { if (kode.length >= 8) look(kode) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const join = async () => {
    setBusy(true); setErr('')
    const { error } = await supabase.rpc('gabung', { p_kode: kode, p_person: who || null, p_bawa: bawa })
    if (error) { setBusy(false); play('oops'); return setErr(error.message) }
    dropInvite(); celebrate(); return auth.check()
  }
  const taken = info?.terisi?.[0]; const me = taken ? getPerson(taken === 'piggy' ? 'cow' : 'piggy') : null
  if (!info) return (
    <form onSubmit={(e) => { e.preventDefault(); look(kode) }}>
      <div className="field"><label htmlFor="kd">Kode undangan</label><input id="kd" value={kode} autoCapitalize="characters" autoComplete="off" placeholder="XXXX XXXX XXXX" onChange={(e) => setKode(e.target.value.toUpperCase())} /></div>
      {err && <p className="form-err">{err}</p>}
      <div className="btn-row">{onCancel && <button type="button" className="btn btn-ghost" onClick={() => { dropInvite(); onCancel() }}>Batal</button>}<button className="btn btn-primary" disabled={busy || kode.replace(/\W/g, '').length < 8}>{busy ? 'Sebentar…' : 'Lanjut'}</button></div>
    </form>
  )
  return (
    <div>
      {me ? <div className="meet"><Sprite id={taken} size={72} face={false} className="hop" /><Sprite id={me.id} size={72} face={false} className="hop b" /><p>Bergabung dengan <b>{getPerson(taken).name}</b>. Kamu jadi <b>{me.name}</b>.</p></div> : <><p className="muted" style={{ marginBottom: 12 }}>Rumah {spaced(kode)} masih kosong. Kamu yang mana?</p><PickPerson value={who} onPick={setWho} /></>}
      {info.catatanku > 0 && <label className="switch light" style={{ margin: '14px 0' }}><span><b>Bawa {info.catatanku} transaksiku</b><small>{bawa ? 'Digabung dan bisa dilihat pasangan. Tidak bisa dipisah lagi.' : 'Disimpan terpisah, terbuka lagi kalau kamu keluar.'}</small></span><input type="checkbox" checked={bawa} onChange={() => setBawa(!bawa)} /><i /></label>}
      {pending > 0 && <p className="form-err">Ada {pending} catatan yang belum terkirim. Sambungkan internet dulu.</p>}
      {err && <p className="form-err">{err}</p>}
      <div className="btn-row" style={{ marginTop: 14 }}><button type="button" className="btn btn-ghost" onClick={() => { dropInvite(); if (onCancel) onCancel(); else setInfo(null) }}>Batal</button><button type="button" className="btn btn-primary" disabled={busy || pending > 0 || (!me && !who)} onClick={join}>{busy ? 'Menggabungkan…' : 'Gabung'}</button></div>
    </div>
  )
}
