import { isoOf } from './chatParser'
import { formatRupiahShort } from './format'
import { isCredit } from './money'
import { debtList } from './wealth'

// Pengingat lewat kalender HP: tetap bunyi walau aplikasi tertutup, tanpa server.
const p2 = (n) => String(n).padStart(2, '0')
const stamp = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}00`
const esc = (s) => String(s).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n')
const monthly = (day) => (day <= 28 ? `FREQ=MONTHLY;BYMONTHDAY=${day}` : `FREQ=MONTHLY;BYMONTHDAY=${Array.from({ length: day - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1`)

function nextMonthly(day, h, now) {
  for (let k = 0; ; k++) { const y = now.getFullYear(); const m = now.getMonth() + k; const d = new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()), h); if (d > now) return d }
}

export function reminders(data, time, now = new Date()) {
  const [h, mi] = time.split(':').map(Number)
  const daily = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, mi); if (daily <= now) daily.setDate(daily.getDate() + 1)
  const list = [{ id: 'harian', icon: '✏️', title: 'Catat uang hari ini', sub: `Tiap hari pukul ${time}`, start: daily, rule: 'FREQ=DAILY' }]
  for (const b of data.bills.filter((x) => x.active !== false)) list.push({ id: `b${b.id}`, icon: b.icon, title: `${b.type === 'income' ? 'Uang masuk' : 'Bayar'} ${b.name} ${formatRupiahShort(b.amount)}`, sub: `Tiap tanggal ${b.due_day}`, start: nextMonthly(b.due_day, 9, now), rule: monthly(b.due_day), eve: true })
  for (const w of data.wallets.filter((x) => isCredit(x) && x.due_day)) list.push({ id: `w${w.id}`, icon: w.icon, title: `Bayar ${w.name}`, sub: `Tiap tanggal ${w.due_day}`, start: nextMonthly(w.due_day, 9, now), rule: monthly(w.due_day), eve: true })
  for (const d of debtList(data).filter((x) => x.left > 0 && x.due_date && x.due_date >= isoOf(now))) list.push({ id: `d${d.id}`, icon: d.kind === 'utang' ? '🤲' : '🫴', title: `${d.kind === 'utang' ? 'Bayar utang' : 'Tagih'} ${d.name} ${formatRupiahShort(d.left)}`, sub: `Sekali, ${d.due_date.split('-').reverse().join('/')}`, start: new Date(`${d.due_date}T09:00`), eve: true })
  for (const g of data.goals) for (const x of (g.items || []).filter((i) => !i.done && i.date && i.date >= isoOf(now))) list.push({ id: `g${x.id}`, icon: g.icon, title: `${x.name}${x.amount ? ` ${formatRupiahShort(x.amount)}` : ''}`, sub: `${g.name}, ${x.date.split('-').reverse().join('/')}`, start: new Date(`${x.date}T09:00`), eve: true })
  return list
}
const endOf = (e) => new Date(+e.start + 9e5)

export function toICS(list, url) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bunny & Cow//ID', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Bunny & Cow']
  for (const e of list) {
    L.push('BEGIN:VEVENT', `UID:${e.id}@bunnyandcow`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(e.start)}`, `DTEND:${stamp(endOf(e))}`, `SUMMARY:${esc(`${e.icon} ${e.title}`)}`, `DESCRIPTION:${esc(url)}`, `URL:${url}`)
    if (e.rule) L.push(`RRULE:${e.rule}`)
    for (const tr of e.eve ? ['-PT14H', 'PT0M'] : ['PT0M']) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:${tr}`, 'END:VALARM')
    L.push('END:VEVENT')
  }
  L.push('END:VCALENDAR')
  // baris panjang dilipat per 60 huruf sesuai aturan format kalender
  return L.map((l) => { const c = [...l]; const o = []; while (c.length > 60) o.push(c.splice(0, 60).join('')); o.push(c.join('')); return o.join('\r\n ') }).join('\r\n')
}
export const googleLink = (e, url) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: `${e.icon} ${e.title}`, dates: `${stamp(e.start)}/${stamp(endOf(e))}`, details: url, ...(e.rule ? { recur: `RRULE:${e.rule}` } : {}) })}`
