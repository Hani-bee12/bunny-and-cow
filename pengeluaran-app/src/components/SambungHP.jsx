import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { DEMO } from '../lib/ask'
import { box } from '../lib/net'
import { celebrate, play } from '../lib/sound'
import Icon from './Icon'
import Sprite from '../world/Sprite'
import { NeedSQL } from './Sheet'

const READY = import.meta.env.VITE_SHORTCUT_URL // tautan iCloud Shortcut siap pasang, kalau sudah dibuat

// Tiruan blok aksi di aplikasi Shortcuts, supaya tinggal dicocokkan.
const Act = ({ c, icon, children }) => <div className="act"><i style={{ background: c }}>{icon}</i><span>{children}</span></div>
const V = ({ children }) => <em>{children}</em>
const Send = ({ from }) => <Act c="#3DA35D" icon="↑">Get contents of <V>alamatmu</V><small>Ketuk panah di aksi ini, lalu isi:</small><small>Method: <V>POST</V></small><small>Request Body: <V>JSON</V></small><small>Add new field, Text: <V>teks</V> isinya <V>{from}</V></small></Act>

const WAYS = {
  ios: [
    { id: 'auto', icon: 'bell', title: 'Otomatis tiap ada notif', desc: 'iOS 27 ke atas. Tidak perlu melakukan apa-apa lagi.', steps: [
      { t: 'Buat otomatisasi', d: <>Di Shortcuts, buka tab <b>Automation</b>, tekan <b>+</b>, pilih <b>Notification</b>.</>, open: 'shortcuts://' },
      { t: 'Pilih aplikasi bank', d: <>Pilih BCA, Livin, GoPay, atau lainnya. Di filter isi pesan, ketik <b>Rp</b>. Pilih <b>Run Immediately</b>.</> },
      { t: 'Tambah satu aksi ini', d: <><Send from="Shortcut Input" />Cari <b>Get Contents of URL</b>, lalu tempel alamat tadi.</> },
      { t: 'Selesai', d: <>Tekan centang. Punya beberapa bank? Ulangi untuk tiap aplikasi.</> },
    ] },
    { id: 'tap', icon: 'phone', title: 'Ketuk belakang HP 2x', desc: 'Bisa di iOS lama juga. Ketuk saat notifnya kelihatan di layar.', steps: [
      { t: 'Buat Shortcut baru', d: <>Beri nama <b>Catat Bunny</b>, lalu tambahkan tiga aksi ini berurutan.</>, open: 'shortcuts://create-shortcut' },
      { t: 'Isi aksinya', d: <><Act c="#5B7FDB" icon="▣">Take screenshot</Act><Act c="#E0A93B" icon="T">Extract text from <V>Screenshot</V></Act><Send from="Text from Image" /></> },
      { t: 'Pasang ke ketukan', d: <>Buka <b>Settings, Accessibility, Touch, Back Tap, Double Tap</b>, lalu pilih <b>Catat Bunny</b>.</> },
      { t: 'Coba', d: <>Waktu notif bank muncul, atau saat membuka bukti transfer, ketuk punggung HP dua kali. Tekan <b>Allow</b> kalau ditanya izin.</> },
    ], more: <>Punya tombol Action di iPhone? Buka <b>Settings, Action Button, Shortcut</b>, lalu pilih <b>Catat Bunny</b>. Klik dua kali tombol power tidak bisa diganti, karena sudah dipakai Apple untuk Wallet.</> },
  ],
  android: [
    { id: 'auto', icon: 'bell', title: 'Otomatis tiap ada notif', desc: 'Pakai aplikasi gratis MacroDroid. Sekali atur.', steps: [
      { t: 'Pasang MacroDroid', d: <>Ambil dari Play Store, lalu izinkan <b>akses notifikasi</b>.</> },
      { t: 'Pemicu', d: <>Buat macro baru. Pilih <b>Notification Received</b>, centang aplikasi bank dan e-wallet, isi teks mengandung <b>Rp</b>.</> },
      { t: 'Aksi', d: <>Pilih <b>HTTP Request</b>, metode <b>POST</b>, tempel alamat tadi. Isi body dengan <b>judul dan teks notifikasi</b> dari tombol titik tiga.</> },
      { t: 'Selesai', d: <>Simpan. Matikan penghemat baterai untuk MacroDroid supaya tetap jalan.</> },
    ] },
    { id: 'tap', icon: 'phone', title: 'Bagikan dari aplikasi lain', desc: 'Tanpa aplikasi tambahan.', steps: [
      { t: 'Pasang ke layar utama', d: <>Buka menu Chrome, lalu pilih <b>Tambahkan ke layar utama</b>.</> },
      { t: 'Bagikan teksnya', d: <>Blok teks notif atau bukti transfer, tekan <b>Bagikan</b>, pilih <b>Bunny &amp; Cow</b>.</> },
    ] },
  ],
}

export default function SambungHP({ data, onOpenInbox }) {
  const [os, setOs] = useState(/android/i.test(navigator.userAgent) ? 'android' : 'ios')
  const [way, setWay] = useState(null); const [done, setDone] = useState(() => box.get('bc_sambung', {}))
  const [kunci, setKunci] = useState(DEMO ? '0123456789abcdef0123456789abcdef' : ''); const [ok, setOk] = useState(false)
  const [test, setTest] = useState(''); const [came, setCame] = useState(false)
  const seen = useRef(null); const wait = !!way && !came
  useEffect(() => { if (!DEMO && data.v4) supabase.rpc('info_keluarga').then(({ data: d }) => setKunci(d?.kunci || '')) }, [data.v4])
  // Selama tutorial terbuka, tunggu notif pertama masuk.
  useEffect(() => { const ids = data.inbox.map((n) => n.id); if (seen.current && wait && ids.some((x) => !seen.current.includes(x))) { setCame(true); celebrate() } seen.current = ids }, [data.inbox, wait])
  useEffect(() => { if (!wait || DEMO) return undefined; const t = setInterval(() => document.visibilityState === 'visible' && data.refresh(), 5000); return () => clearInterval(t) }, [wait, data.refresh])
  if (!data.v3 || !data.v4) return <NeedSQL v={4} />

  const url = `${window.location.origin}/hp/${kunci}`
  const copy = async () => { try { await navigator.clipboard.writeText(url); setOk(true); play('coin') } catch { window.prompt('Salin alamat ini', url) } }
  const check = async () => {
    if (DEMO) return setTest('Tesnya jalan di aplikasi asli.')
    setTest('Mengecek…')
    try { const r = await fetch(url, { cache: 'no-store' }); const t = await r.text(); return setTest(/<!doctype/i.test(t) ? 'Pintunya belum terpasang di server. Tunggu situsnya selesai diperbarui.' : t) } catch { return setTest('Belum tersambung. Cek internetmu.') }
  }
  const W = WAYS[os].find((x) => x.id === way)
  const mark = (i) => { const k = `${os}-${way}`; const l = done[k] || []; const n = { ...done, [k]: l.includes(i) ? l.filter((x) => x !== i) : [...l, i] }; setDone(n); box.set('bc_sambung', n); play('tap') }
  const marks = done[`${os}-${way}`] || []

  if (!W) return (
    <div>
      <div className="chips"><button className={os === 'ios' ? 'active' : ''} onClick={() => setOs('ios')}>iPhone</button><button className={os === 'android' ? 'active' : ''} onClick={() => setOs('android')}>Android</button></div>
      {WAYS[os].map((x) => <button key={x.id} type="button" className="card way" onClick={() => { setWay(x.id); setCame(false); window.scrollTo(0, 0) }}><span className="mission-ico"><Icon name={x.icon} size={28} /></span><span><b>{x.title}</b><small>{x.desc}</small></span><Icon name="right" size={20} /></button>)}
      <div className="card"><h3>Yang akan terjadi</h3><p className="muted">Notif bank masuk ke kotak Bunny &amp; Cow. Kamu cek, lalu tekan Simpan. OTP dibuang, dan nomor rekening panjang disamarkan.</p></div>
      <p className="jar-note">Tidak mau atur apa-apa? Tangkap layar bukti transfernya, lalu pakai Foto struk di Beranda.</p>
    </div>
  )
  return (
    <div>
      <button type="button" className="link" onClick={() => setWay(null)}>Pilih cara lain</button>
      <div className="hero-card">
        <h3>{W.title}</h3><small>Alamat pribadimu. Cuma ini yang perlu ditempel.</small>
        <code className="addr">{url.replace(/^https?:\/\//, '').replace(/(\/hp\/.{4}).*(.{4})$/, '$1…$2')}</code>
        <div className="btn-row"><button type="button" className="btn btn-primary" disabled={!kunci} onClick={copy}><Icon name={ok ? 'check' : 'copy'} size={18} />{ok ? 'Tersalin' : 'Salin alamat'}</button><button type="button" className="btn btn-light" disabled={!kunci} onClick={check}>Cek</button></div>
        {test && <small role="status" className="addr-say">{test}</small>}
      </div>
      {READY && os === 'ios' && way === 'tap' && <a className="btn btn-primary" style={{ marginBottom: 12 }} href={READY}>Pasang Shortcut siap pakai</a>}
      <ol className="guide">{W.steps.map((s, i) => (
        <li key={s.t} className={marks.includes(i) ? 'ok' : ''}><button type="button" className="tick" role="checkbox" aria-checked={marks.includes(i)} aria-label={`Selesai: ${s.t}`} onClick={() => mark(i)}>{marks.includes(i) ? <Icon name="check" size={16} /> : i + 1}</button><div><b>{s.t}</b><div className="guide-d">{s.d}</div>{s.open && <a className="btn btn-small" href={s.open}>Buka Shortcuts</a>}</div></li>
      ))}</ol>
      <div className={`card wait-card ${came ? 'on' : ''}`}><Sprite id="piggy" size={52} face={false} className={came ? 'hop' : ''} /><div><b>{came ? 'Tersambung! Notif pertama masuk.' : 'Menunggu notif pertama…'}</b><small>{came ? 'Mulai sekarang tinggal cek dan simpan.' : 'Biarkan halaman ini terbuka, lalu coba dari langkah terakhir.'}</small></div>{came && <button type="button" className="btn btn-small" onClick={onOpenInbox}>Lihat</button>}</div>
      {W.more && <p className="jar-note">{W.more}</p>}
      <p className="jar-note">Nama menu di atas untuk HP berbahasa Inggris. Alamat ini hanya bisa menambah notif, tidak bisa membuka catatanmu. Tetap jangan dibagikan.</p>
    </div>
  )
}
