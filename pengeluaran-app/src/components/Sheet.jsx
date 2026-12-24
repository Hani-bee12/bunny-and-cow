import { useEffect } from 'react'
import Icon from './Icon'

export default function Sheet({ title, onClose, children, foot }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head"><h3>{title}</h3><button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="close" /></button></div>
        {children}
        {foot}
      </div>
    </div>
  )
}
const FILES = { 3: 'migration_v3_tagihan_transfer_notif.sql', 4: 'migration_v4_login_utang_aset.sql' }
export function NeedSQL({ v = 3 }) {
  return (
    <div className="card notice"><Icon name="warn" size={26} /><div><b>Satu langkah lagi di Supabase</b>
      <p>Jalankan <code>supabase/{FILES[v]}</code> di SQL Editor, lalu buka ulang aplikasinya. Fitur lama tetap jalan seperti biasa.</p></div></div>
  )
}
