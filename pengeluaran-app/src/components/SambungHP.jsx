import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { DEMO } from '../lib/ask'
import Icon from './Icon'
import { NeedSQL } from './Sheet'

const URL_ = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

function Copy({ label, value }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" className="copy-row" onClick={async () => { try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500) } catch { window.prompt('Salin teks ini', value) } }}>
      <span><small>{label}</small><code>{value}</code></span><Icon name={ok ? 'check' : 'copy'} size={20} />
    </button>
  )
}

export default function SambungHP({ data, onOpenInbox }) {
  const [kunci, setKunci] = useState(DEMO ? 'contoh-kunci-keluarga' : '')
  useEffect(() => { if (!DEMO && data.v4) supabase.rpc('info_keluarga').then(({ data: d }) => setKunci(d?.kunci || '')) }, [data.v4])
  const [os, setOs] = useState(/iphone|ipad/i.test(navigator.userAgent) ? 'ios' : 'android')
  const [test, setTest] = useState('')
  const site = window.location.origin
  const tryIt = async () => {
    if (DEMO) return setTest('Percobaan ini jalan di aplikasi asli. Contoh notifnya sudah ada di Beranda.')
    setTest('Mengirim…')
    let error = ''
    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token
      const r = await fetch(`${URL_}/rest/v1/rpc/catat_notif`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'text/plain', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: 'Tes: Pembayaran QRIS berhasil ke KOPI KENANGAN sebesar Rp 25.000' })
      if (!r.ok) error = (await r.json().catch(() => ({}))).message || `kode ${r.status}`
    } catch (e) { error = e.message }
    if (error) return setTest(`Belum tersambung: ${error}`)
    setTest('Masuk! Cek kotak notif.'); await data.refresh(); return onOpenInbox()
  }
  if (!data.v3) return <NeedSQL />
  return (
    <div>
      <div className="chips"><button className={os === 'android' ? 'active' : ''} onClick={() => setOs('android')}>Android</button><button className={os === 'ios' ? 'active' : ''} onClick={() => setOs('ios')}>iPhone</button></div>
      <div className="card">
        <h3>Yang akan terjadi</h3>
        <p className="muted">HP meneruskan notif bank ke kotak masuk Bunny &amp; Cow. Kamu cek, lalu tekan Simpan. OTP dibuang, dan nomor rekening panjang disamarkan.</p>
      </div>
      {os === 'android' ? (
        <ol className="steps">
          <li>Pasang <b>MacroDroid</b> dari Play Store, lalu izinkan akses notifikasi.</li>
          <li>Buat macro baru. Pemicu: <b>Notification Received</b>, pilih aplikasi bank dan e-wallet kalian, isi teks mengandung <b>Rp</b>.</li>
          <li>Aksi: <b>HTTP Request</b>, metode <b>POST</b>, lalu isi alamat ini.<Copy label="Alamat" value={`${URL_}/rest/v1/rpc/catat_notif`} /></li>
          <li>Tambah header <b>apikey</b> dengan nilai ini.<Copy label="apikey" value={KEY} /></li>
          {kunci && <li>Tambah header <b>x-kunci</b>. Ini kunci keluarga, jangan dibagikan.<Copy label="x-kunci" value={kunci} /></li>}
          <li>Isi body: tipe <b>text/plain</b>. Tekan tombol tiga titik, lalu pilih judul dan teks notifikasi.</li>
          <li>Simpan. Bayar sesuatu, notifnya muncul di Beranda.</li>
        </ol>
      ) : (
        <ol className="steps">
          <li>Buka <b>Shortcuts</b>, tab <b>Automation</b>, lalu tekan tambah.</li>
          <li>Di iOS 27, pilih pemicu notifikasi dari aplikasi bank kalian kalau tersedia. Di iOS lama, pakai pemicu <b>Message</b> (SMS bank) dengan isi mengandung <b>Rp</b>. Pilih <b>Run Immediately</b>.</li>
          <li>Tambah aksi <b>Get Contents of URL</b>, metode <b>POST</b>.<Copy label="Alamat" value={`${URL_}/rest/v1/rpc/catat_notif`} /></li>
          <li>Tambah header <b>Content-Type</b> berisi <b>text/plain</b>, dan <b>apikey</b> dengan nilai ini.<Copy label="apikey" value={KEY} /></li>
          {kunci && <li>Tambah header <b>x-kunci</b>. Ini kunci keluarga, jangan dibagikan.<Copy label="x-kunci" value={kunci} /></li>}
          <li>Request Body: <b>File</b>, isi dengan teks dari pemicu tadi.</li>
        </ol>
      )}
      <div className="card">
        <h3>Tanpa pengaturan apa pun</h3>
        <p className="muted">Tangkap layar bukti transfer atau notif, lalu buka Foto struk di Beranda.{os === 'android' ? ' Setelah aplikasi dipasang ke layar utama, teks dari aplikasi lain juga bisa dibagikan langsung ke Bunny & Cow.' : ' Bisa juga lewat Shortcuts: aksi Extract Text from Image, lalu Open URLs ke alamat ini ditambah teksnya.'}</p>
        {os === 'ios' && <Copy label="Alamat buka cepat" value={`${site}/?catat=`} />}
      </div>
      <button className="btn btn-primary" onClick={tryIt}>Kirim notif percobaan</button>
      {test && <p className="muted" role="status">{test}</p>}
    </div>
  )
}
