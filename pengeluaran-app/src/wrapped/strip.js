import { BUNNY, COW, runs } from '../world/sprites'
import { formatRupiahShort as rs } from '../lib/format'

const R = { p: runs(BUNNY), c: runs(COW) }
const wrap = (g, text, w) => { const out = ['']; for (const word of text.split(' ')) { const t = `${out.at(-1)} ${word}`.trim(); if (g.measureText(t).width > w && out.at(-1)) out.push(word); else out[out.length - 1] = t } return out }

// Kartu foto box, digambar di canvas supaya bisa disimpan sebagai PNG.
export async function drawStrip(cv, s, showMoney) {
  await Promise.all([document.fonts?.load('48px "Jersey 15"'), document.fonts?.load('700 28px "Plus Jakarta Sans Variable"')]).catch(() => {})
  const W = 720; const H = 1280; cv.width = W; cv.height = H
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false
  const box = (x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
  box(0, 0, W, H, '#FFFBF4')
  const D = '"Jersey 15", sans-serif'; const T = '"Plus Jakarta Sans Variable", sans-serif'
  const text = (t, x, y, f, c, a = 'left') => { g.font = f; g.fillStyle = c; g.textAlign = a; g.fillText(t, x, y) }
  const put = (list, x, y, k) => { for (const r of list) { g.fillStyle = r.c; g.fillRect(x + r.x * k, y + r.y * k, r.w * k, k + 0.6) } }
  const skies = [['#F7C9A8', '#C9778A'], ['#A9D3D2', '#4C8C8A'], ['#3A3F72', '#23274E']]
  skies.forEach(([sky, land], i) => {
    const x = 40; const y = 40 + i * 232; const w = W - 80; const h = 216
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 22); g.clip()
    box(x, y, w, h, sky); box(x, y + h - 42, w, 42, land)
    for (let k = 0; k < 12; k++) { const cx = x + 26 + k * 54; const cy = y + 22 + Math.sin((k / 11) * Math.PI) * 14; g.strokeStyle = 'rgba(70,38,61,.4)'; g.lineWidth = 2; if (k < 11) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 54, y + 22 + Math.sin(((k + 1) / 11) * Math.PI) * 14); g.stroke() } box(cx - 7, cy, 14, 18, k % 2 ? '#FFE3A3' : '#F2A65A', 5) }
    const k = 7; const base = y + h - 20 - 20 * k + 6
    if (i === 0) { put(R.p, x + 175, base, k); put(R.c, x + 335, base, k) }
    if (i === 1) { put(R.p, x + 205, base - 34, k); put(R.c, x + 305, base, k) }
    if (i === 2) { put(R.c, x + 180, base - 20, k); put(R.p, x + 318, base - 20, k); g.fillStyle = '#FF8FA8'; const hx = x + 303; const hy = y + 44; [[0, 1, 2], [3, 1, 2], [0, 2, 5], [1, 3, 3], [2, 4, 1]].forEach(([a, b, c]) => g.fillRect(hx + a * 6, hy + b * 6, c * 6, 6)); }
    g.restore()
  })
  text(s.label.toUpperCase(), W / 2, 780, `700 24px ${T}`, '#7A5A6E', 'center')
  text(s.persona[0], W / 2, 838, `62px ${D}`, '#46263D', 'center')
  g.font = `600 25px ${T}`; wrap(g, s.persona[1], W - 140).forEach((l, i) => text(l, W / 2, 882 + i * 34, `600 25px ${T}`, '#7A5A6E', 'center'))
  const pct = (v) => (s.income ? `${Math.round((v / s.income) * 100)}%` : '-')
  const cells = [['Hari nyatet', String(s.days)], ['Ditabung', showMoney ? rs(s.alloc) : pct(s.alloc)], ['Belanja', showMoney ? rs(s.expense) : `${s.cats.reduce((a, c) => a + c.count, 0)} kali`]]
  cells.forEach(([l, v], i) => { const x = 40 + i * 218; box(x, 950, 204, 118, '#F6E6E1', 20); text(v, x + 102, 1008, `48px ${D}`, '#A03E6C', 'center'); text(l, x + 102, 1044, `600 21px ${T}`, '#6B4C60', 'center') })
  text('Paling sering dituju', 40, 1112, `700 23px ${T}`, '#7A5A6E')
  s.cats.slice(0, 3).forEach((c, i) => { text(`${i + 1}. ${c.name}`, 40, 1150 + i * 35, `700 26px ${T}`, '#46263D'); text(showMoney ? rs(c.value) : `${Math.round((c.value / s.expense) * 100)}%`, W - 40, 1150 + i * 35, `700 26px ${T}`, '#46263D', 'right') })
  text('Bunny & Cow', W - 40, 1112, `28px ${D}`, '#A03E6C', 'right')
}
