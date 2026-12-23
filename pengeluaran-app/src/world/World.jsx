import { useEffect, useRef, useState } from 'react'
import { SCENES } from './scenes'
import { BUNNY, COW, COIN, runs } from './sprites'

const S = 3 // 1 piksel gambar = 3 piksel layar
const H = 114
const G = 13 // tebal tanah
const RUN = { piggy: runs(BUNNY), cow: runs(COW), coin: runs(COIN) }
const BLINK = { piggy: runs(BUNNY.map((r, i) => (i === 8 ? r.replaceAll('E', 'W') : r))), cow: runs(COW.map((r, i) => (i === 6 ? r.replaceAll('E', 'W') : r))) }

export const isNight = (themeId, now = new Date()) => SCENES[themeId].always || now.getHours() < 5 || now.getHours() >= 18

// Dunia hidup. weather: 'cerah' | 'berawan' | 'hujan'; flowers: jumlah bunga dari streak.
export default function World({ theme, weather = 'cerah', flowers = 0, still = false, getLine, onTap, night: forceNight }) {
  const canvas = useRef(null)
  const bubble = useRef(null)
  const props = useRef({})
  const [say, setSay] = useState(null)
  props.current = { theme, weather, flowers, getLine, onTap, setSay }
  const night = forceNight ?? isNight(theme)

  useEffect(() => {
    if (!say) return undefined
    const id = setTimeout(() => setSay(null), 4200)
    return () => clearTimeout(id)
  }, [say])

  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let W = 130
    const resize = () => { W = Math.max(70, Math.ceil(el.parentElement.clientWidth / S)); el.width = W; el.height = H; el.style.width = `${W * S}px`; el.style.height = `${H * S}px`; draw() }
    const B = H - G
    const p = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w, h) }
    let t = 0; let spin = 0; let boost = 0
    const mk = (id, frac) => ({ id, frac, x: 0, to: null, wait: 1 + Math.random() * 3, hop: 0, blink: 2 + Math.random() * 3 })
    const who = [mk('piggy', 0.36), mk('cow', 0.56)]
    const coins = []
    const step = (dt) => {
      t += dt; boost = Math.max(0, boost - dt * 0.45); spin += dt * (1 + boost * 7)
      for (const a of who) {
        a.hop = Math.max(0, a.hop - dt); a.blink -= dt
        if (a.blink < -0.14) a.blink = 2 + Math.random() * 4
        if (a.to == null) { a.wait -= dt; if (a.wait <= 0) a.to = Math.min(0.76, Math.max(0.2, a.id === 'piggy' ? 0.2 + Math.random() * 0.26 : 0.52 + Math.random() * 0.24)) } else {
          const d = a.to - a.frac; const v = dt * 0.05
          if (Math.abs(d) <= v) { a.frac = a.to; a.to = null; a.wait = 2 + Math.random() * 5 } else a.frac += Math.sign(d) * v
        }
      }
      for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; c.d -= dt; if (c.d > 0) continue; c.vy += dt * 130; c.y += c.vy * dt; if (c.y > B - 4) { c.y = B - 4; c.vy *= -0.45; c.n += 1 } if (c.n > 3) coins.splice(i, 1) }
    }
    const sprite = (list, x, y, squash = 0) => { for (const r of list) p(x + r.x, y + r.y + (squash && r.y > 12 ? 0 : squash), r.w, 1, r.c) }
    function draw() {
      const { theme: th, weather: we, flowers: fl } = props.current
      const sc = SCENES[th]; const nt = forceNight ?? isNight(th)
      const sky = nt ? sc.night : sc.day
      const bh = Math.ceil(B / sky.length)
      sky.forEach((c, i) => p(0, i * bh, W, bh + 1, c))
      for (let i = 1; i < sky.length; i++) for (let x = i % 2; x < W; x += 2) p(x, i * bh - 1, 1, 1, sky[i])
      const o = { night: nt, spin, boost }
      if (nt) for (let i = 0; i < W / 6; i++) { const on = Math.sin(t * 1.5 + i * 2.1) > -0.5; if (on) p((i * 37) % W, (i * 23) % (B - 40), 1, 1, '#FFF3C4') }
      if (sc.celestial && we !== 'hujan') {
        const cx = W - 21; const cy = 34
        for (let y = -7; y <= 7; y++) {
          const w = Math.floor(Math.sqrt(56 - y * y))
          for (let x = -w; x <= w; x++) if (!nt || (x - 4) ** 2 + (y + 2) ** 2 > 34) p(cx + x, cy + y, 1, 1, nt ? '#FFE9A0' : y < -2 ? '#FFF0A8' : '#FFD84F')
        }
      }
      sc.back(p, W, B, t, o)
      const nC = we === 'cerah' ? 2 : 5
      const cc = we === 'hujan' ? (nt ? '#5D6684' : '#8D96AE') : nt ? 'rgba(255,255,255,.28)' : '#FFFFFF'
      for (let i = 0; i < nC; i++) { const x = Math.round((i * 57 + t * (1.6 + (i % 3) * 0.7)) % (W + 34)) - 30; const y = 24 + ((i * 17) % 24); p(x + 4, y, 10, 3, cc); p(x, y + 3, 22, 4, cc); p(x + 12, y - 2, 6, 3, cc) }
      sc.mid(p, W, B, t, o)
      // tanah
      p(0, B, W, G, sc.ground[1]); p(0, B, W, 3, sc.ground[0])
      for (let x = 0; x < W; x += 5) p(x, B + 3, 2 + ((x * 3) % 3), 1, sc.ground[0])
      for (let i = 0; i < W / 7; i++) p((i * 31) % W, B + 6 + ((i * 5) % 6), 3, 1, sc.ground[2])
      // bunga dari streak
      const petal = ['#FF7FB0', '#FFD04A', '#FFFFFF', '#FF8A5B', '#A992F2']
      for (let i = 0; i < Math.min(fl, 14); i++) { const x = Math.round(4 + ((W - 12) / 14) * ((i * 5) % 14)); const s = Math.sin(t * 1.7 + i) > 0.4 ? 1 : 0; const c = petal[i % 5]; p(x + 1, B - 3, 1, 4, '#2E8F5B'); p(x + s, B - 6, 3, 1, c); p(x - 1 + s, B - 5, 5, 1, c); p(x + 1 + s, B - 5, 1, 1, '#E89A1C'); p(x + s, B - 4, 3, 1, c) }
      // karakter
      for (const a of who) {
        const w = a.id === 'cow' ? 18 : 16
        const walk = a.to != null
        const up = a.hop > 0 ? Math.round(Math.abs(Math.sin(a.hop * 7)) * 11) : walk ? (Math.floor(t * 6) % 2) : 0
        const breathe = !walk && !a.hop && Math.sin(t * 2 + (a.id === 'cow' ? 1 : 0)) > 0.3 ? 1 : 0
        a.x = Math.round(a.frac * W - w / 2)
        const y = B - 19 - up + 2
        p(a.x + 3, B + 1, w - 6, 1, 'rgba(40,10,50,.22)')
        sprite((a.blink < 0 ? BLINK : RUN)[a.id], a.x, y, breathe)
        a.top = y
      }
      for (const c of coins) if (c.d <= 0) sprite(RUN.coin, Math.round(c.x), Math.round(c.y))
      if (we === 'hujan') for (let i = 0; i < W / 3; i++) p((i * 29 + Math.floor(t * 12)) % W, (i * 47 + Math.floor(t * 90)) % B, 1, 4, 'rgba(225,238,255,.6)')
      if (sc.snow && we !== 'hujan') for (let i = 0; i < W / (boost > 0 ? 2 : 5); i++) p(Math.round((i * 41 + Math.sin(t + i) * 5) % W), Math.round((i * 31 + t * (7 + (i % 4) * 3)) % B), 1 + (i % 2), 1 + (i % 2), '#FFFFFF')
      const b = bubble.current
      if (b?.dataset.who) { const a = who.find((x) => x.id === b.dataset.who); if (a) { const cw = el.parentElement.clientWidth; const bw = b.offsetWidth; const ax = (a.x + 8) * S; const left = Math.max(8, Math.min(cw - bw - 8, ax - bw / 2)); b.style.left = `${left}px`; b.style.bottom = `${(H - a.top) * S + 9}px`; b.style.setProperty('--tail', `${Math.max(12, Math.min(bw - 20, ax - left - 5))}px`) } }
    }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(el.parentElement)
    let raf; let last = performance.now(); let acc = 0
    const loop = (now) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt; if (acc < 0.055) return; step(acc); acc = 0; draw() }
    if (!still && !calm) raf = requestAnimationFrame(loop)
    const redraw = setInterval(() => { if (still || calm) draw() }, 400)
    const tap = (e) => {
      const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / S; const y = (e.clientY - r.top) / S
      const a = who.find((k) => x > k.x - 3 && x < k.x + 21 && y > (k.top ?? B - 20) - 4 && y < H)
      const c = props.current
      if (a) { a.hop = 0.9; a.to = null; a.wait = 4; c.setSay({ who: a.id, text: c.getLine?.(a.id) || 'Halo!' }); c.onTap?.('hop'); return }
      const sc = SCENES[c.theme]; const [hx, hy, hw, hh] = sc.hit(W, B)
      if (x >= hx && x <= hx + hw && y >= hy && y <= hy + hh) { boost = 1.4; who.forEach((k) => { k.hop = 0.45; k.to = null; k.wait = 3 }); c.setSay({ who: 'piggy', text: sc.say }); c.onTap?.('trick') }
    }
    const coin = () => { who.forEach((k) => { k.hop = 0.9; k.to = null; k.wait = 4 }); for (let i = 0; i < 9; i++) coins.push({ x: W * 0.3 + Math.random() * W * 0.36, y: 4, vy: 0, n: 0, d: i * 0.09 }) }
    if (!still) { el.addEventListener('pointerdown', tap); window.addEventListener('bc:coin', coin) }
    return () => { cancelAnimationFrame(raf); clearInterval(redraw); ro.disconnect(); el.removeEventListener('pointerdown', tap); window.removeEventListener('bc:coin', coin) }
  }, [theme, still, forceNight])

  return (
    <div className={`world ${night ? 'night' : 'day'}`}>
      <canvas ref={canvas} role="img" aria-label="Bunny dan Cow di dunia kecil mereka" />
      {!still && <div ref={bubble} className={`world-say ${say ? 'on' : ''}`} data-who={say?.who || ''} aria-live="polite">{say?.text}</div>}
    </div>
  )
}
