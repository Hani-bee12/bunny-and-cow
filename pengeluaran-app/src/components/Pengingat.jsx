import { useState } from 'react'
import { Head } from './Icon'
import { DEMO } from '../lib/ask'
import { box } from '../lib/net'
import { googleLink, reminders, toICS } from '../lib/remind'
import { saveFile } from './Cadangan'

export default function Pengingat({ data }) {
  const [os, setOs] = useState(/iphone|ipad|mac/i.test(navigator.userAgent) ? 'ios' : 'android')
  const [time, setTime] = useState(box.get('bc_jam', '20:30')); const [msg, setMsg] = useState('')
  const list = reminders(data, time || '20:30'); const url = window.location.origin
  return (
    <div>
      <div className="card">
        <p>Pengingat dipasang di kalender HP, jadi tetap bunyi walau aplikasi ini tertutup.</p>
        <div className="field" style={{ margin: '14px 0 0' }}><label htmlFor="jm">Jam nyatet harian</label><input id="jm" type="time" value={time} onChange={(e) => { setTime(e.target.value); if (e.target.value) box.set('bc_jam', e.target.value) }} /></div>
      </div>
      <div className="chips"><button className={os === 'android' ? 'active' : ''} onClick={() => setOs('android')}>Android</button><button className={os === 'ios' ? 'active' : ''} onClick={() => setOs('ios')}>iPhone</button></div>
      <Head icon="bell">{list.length} pengingat</Head>
      <div className="card">{list.map((e) => (
        <div key={e.id} className="tx-item"><span className="cat-icon">{e.icon}</span><div className="tx-info"><div className="tx-title">{e.title}</div><div className="tx-meta">{e.sub}</div></div>
          {os === 'android' && <a className="btn btn-small" href={googleLink(e, url)} target="_blank" rel="noreferrer" aria-label={`Pasang ${e.title}`}>Pasang</a>}</div>
      ))}</div>
      {os === 'ios' && <button className="btn btn-primary" onClick={() => { if (DEMO) return setMsg('Jalan di aplikasi asli.'); saveFile('bunny-cow-pengingat.ics', toICS(list, url), 'text/calendar;charset=utf-8'); return setMsg('Buka file yang terunduh, lalu tekan Tambah Semua.') }}>Pasang semua di Kalender</button>}
      {msg && <p className="muted center" role="status">{msg}</p>}
      <p className="jar-note">{os === 'android' ? 'Tombol Pasang membuka Google Calendar, tinggal tekan Simpan. ' : 'Tagihan diingatkan malam sebelumnya dan pagi harinya. '}Kalau nominal atau tanggal jadwal berubah, pasang ulang. Peringatan budget hanya muncul saat aplikasi dibuka.</p>
    </div>
  )
}
