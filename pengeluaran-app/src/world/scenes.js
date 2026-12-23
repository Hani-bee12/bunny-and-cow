// Adegan tiap tema digambar per piksel di canvas kecil lalu dibesarkan.
// p(x, y, w, h, warna) = satu kotak piksel.

const line = (p, x0, y0, x1, y1, c, th = 1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= n; i++) p(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), th, th, c)
}
const disc = (p, cx, cy, r, c) => {
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6))
    p(cx - w, cy + y, w * 2 + 1, 1, c)
  }
}
const hill = (p, cx, base, w, h, c) => {
  for (let y = 0; y < h; y++) {
    const k = 1 - Math.pow((h - y) / h, 2)
    const ww = Math.max(2, Math.round((w * Math.sqrt(k)) / 2) * 2)
    p(Math.round(cx - ww / 2), base - h + y, ww, 1, c)
  }
}
const peak = (p, cx, base, h, c, cap) => {
  for (let y = 0; y < h; y++) {
    const ww = Math.floor(y / 2) * 4 + 2
    p(Math.round(cx - ww / 2), base - h + y, ww, 1, y < h * 0.32 + ((y * 7) % 3) ? cap : c)
  }
}
const pine = (p, x, base, s, c, d, snow) => {
  p(x - 1, base - 3, 3, 3, '#6B4636')
  for (let k = 0; k < 3; k++) for (let y = 0; y < 5; y++) {
    const w = 1 + (y + k) * 2 * s
    p(x - (w >> 1), base - 17 + k * 5 + y, w, 1, y === 0 && snow ? snow : c)
    p(x + 1, base - 17 + k * 5 + y, Math.max(0, w >> 1), 1, y === 0 && snow ? snow : d)
  }
}
const palm = (p, x, base, h, sway) => {
  for (let y = 0; y < h; y++) p(x + Math.round(Math.sin(y / 9) * 2), base - y, 2, 1, y % 4 ? '#9A6A3C' : '#7B4F2A')
  const tx = x + Math.round(Math.sin(h / 9) * 2) + sway
  const ty = base - h
  ;[[-9, 3], [-7, -3], [0, -6], [8, -3], [10, 3]].forEach(([dx, dy], i) => line(p, tx, ty, tx + dx, ty + dy, i % 2 ? '#2E8F5B' : '#1F7549', 2))
  p(tx - 1, ty + 1, 2, 2, '#C27B2E'); p(tx + 2, ty + 1, 2, 2, '#C27B2E')
}

export const SCENES = {
  senja: {
    day: ['#F9A66C', '#FBB57A', '#FFC78C', '#FFD7A3', '#FFE5BD'], night: ['#331A52', '#4B2262', '#6B2C6C', '#8F3B70', '#B24F70'],
    ground: ['#C0568A', '#93376E', '#7A2A5E'], celestial: false,
    back(p, W, B, t, o) {
      const cx = Math.round(W * 0.7)
      disc(p, cx, B - 26, 17, o.night ? '#FF9A62' : '#FFF0B8')
      for (let i = 0; i < 4; i++) p(cx - 20, B - 24 + i * 5, 41, 1 + (i >> 1), o.night ? '#8F3B70' : '#FFD7A3')
      hill(p, W * 0.12, B, 110, 24, o.night ? '#6A2A66' : '#E77F7C')
      hill(p, W * 0.55, B, 130, 16, o.night ? '#5A2360' : '#D96A7B')
      hill(p, W * 0.98, B, 90, 28, o.night ? '#6A2A66' : '#E77F7C')
    },
    mid(p, W, B, t, o) {
      // rel + jembatan
      const y = B - 9
      p(0, y + 2, W, 2, '#5C2550')
      for (let x = 0; x < W; x += 16) p(x, y + 4, 3, 5, '#5C2550')
      // kereta lewat
      const L = 78
      const x0 = Math.round(((t * (13 + o.boost * 40)) % (W + L + 70)) - L)
      const cars = [['#E0532A', '#FFD04A'], ['#F2B33D', '#A8276B'], ['#E0532A', '#FFD04A']]
      cars.forEach(([c, s], i) => {
        const x = x0 + i * 21
        p(x, y - 11, 19, 11, c); p(x, y - 12, 19, 1, '#7A2A5E'); p(x, y - 3, 19, 1, s)
        for (let k = 0; k < 3; k++) p(x + 2 + k * 6, y - 9, 4, 4, o.night ? '#FFE9A0' : '#FFF6DC')
        p(x + 3, y, 3, 2, '#4A1D3F'); p(x + 13, y, 3, 2, '#4A1D3F'); p(x + 19, y - 3, 2, 1, '#4A1D3F')
      })
      const lx = x0 + 63
      p(lx, y - 9, 14, 9, '#8E1F5C'); p(lx, y - 14, 7, 6, '#8E1F5C'); p(lx - 1, y - 15, 9, 1, '#5C1340'); p(lx + 1, y - 13, 4, 4, '#FFE9A0')
      p(lx + 9, y - 13, 3, 4, '#5C1340'); p(lx + 14, y - 3, 2, 3, '#FFD04A'); p(lx + 2, y, 3, 2, '#4A1D3F'); p(lx + 9, y, 3, 2, '#4A1D3F')
      for (let i = 0; i < 5; i++) { const s = 2 + (i >> 1); p(lx + 9 - i * 6, y - 17 - i * 2 - ((t * 4 + i) % 2 | 0), s + 1, s, o.night ? '#C98BB0' : '#FFF4EA') }
      // lampu stasiun
      const px = W - 16
      p(px, B - 30, 2, 30, '#4A1D3F'); p(px - 5, B - 31, 12, 2, '#4A1D3F'); p(px - 5, B - 29, 4, 4, '#FFE07A'); p(px + 3, B - 29, 4, 4, '#FFE07A')
    },
    hit: (W, B) => [0, B - 28, W, 20], say: 'Tuut tuuut! 🚂',
  },
  ladang: {
    day: ['#5EBDE8', '#79CAEC', '#97D8F1', '#B7E5F5', '#D8F2F7'], night: ['#1A2C5C', '#24407A', '#335896', '#4A74AA', '#6B93B8'],
    ground: ['#7CC04F', '#4F8F33', '#8A5A33'], celestial: true,
    back(p, W, B, t, o) {
      hill(p, W * 0.2, B, 150, 26, o.night ? '#3F7A52' : '#A8D96B')
      hill(p, W * 0.8, B, 170, 20, o.night ? '#37704A' : '#93CC5C')
      for (let r = 0; r < 4; r++) for (let x = 0; x < 34; x += 4) p(Math.round(W * 0.42) + x + r, B - 12 + r * 3, 2, 2, r % 2 ? '#E9B93A' : '#F6CF55')
    },
    mid(p, W, B, t, o) {
      // lumbung
      const x = 6
      for (let y = 0; y < 9; y++) p(x + 9 - y, B - 30 + y, 12 + y * 2, 1, '#7C2414')
      p(x + 2, B - 21, 26, 21, '#D04A2C'); p(x + 20, B - 21, 8, 21, '#AF3720')
      p(x + 10, B - 13, 11, 13, '#FFF6E0'); p(x + 11, B - 12, 9, 12, '#8E2C18'); line(p, x + 11, B - 12, x + 19, B - 1, '#FFF6E0'); line(p, x + 19, B - 12, x + 11, B - 1, '#FFF6E0')
      p(x + 12, B - 24, 7, 5, '#FFF6E0'); p(x + 13, B - 23, 5, 3, o.night ? '#FFE07A' : '#5A2A20')
      // kincir
      const cx = W - 24; const top = B - 38
      for (let y = 0; y < 38; y++) { const w = 6 + (y >> 2); p(cx - (w >> 1), top + y, w, 1, y % 9 === 8 ? '#D9C7A2' : '#FFF3D6'); p(cx + (w >> 2), top + y, w - (w >> 1) - (w >> 2) + 1, 1, '#E3D0A6') }
      p(cx - 4, top - 3, 8, 3, '#C4391F'); p(cx - 1, B - 9, 4, 9, '#8A5A33'); p(cx - 1, B - 24, 3, 4, o.night ? '#FFE07A' : '#6BB7DC')
      for (let k = 0; k < 4; k++) {
        const a = o.spin * 0.9 + (k * Math.PI) / 2
        const ux = Math.cos(a); const uy = Math.sin(a)
        for (let r = 3; r < 19; r++) { p(Math.round(cx + ux * r), Math.round(top + 2 + uy * r), 1, 1, '#8A5A33'); if (r > 6) { p(Math.round(cx + ux * r - uy * 2), Math.round(top + 2 + uy * r + ux * 2), 2, 2, r % 4 ? '#FFFFFF' : '#C4391F') } }
      }
      p(cx - 1, top + 1, 3, 3, '#7C2414')
      for (let f = 0; f < W; f += 11) if (f > 40 && f < W - 44) { p(f, B - 6, 2, 6, '#FFF6E0'); p(f, B - 4, 11, 1, '#FFF6E0') }
    },
    hit: (W, B) => [W - 46, B - 58, 44, 58], say: 'Wuuush, kincirnya ngebut!',
  },
  sungai: {
    day: ['#5CC9C4', '#7DD6CC', '#9FE3D4', '#C2EEDC', '#E2F7E3'], night: ['#0C2F45', '#124459', '#1B5C6B', '#2C7779', '#4A9385'],
    ground: ['#E7C878', '#C79C4C', '#A67A36'], celestial: true,
    back(p, W, B, t, o) {
      hill(p, W * 0.15, B - 14, 120, 16, o.night ? '#1D5C50' : '#4FAE7E')
      hill(p, W * 0.62, B - 14, 160, 21, o.night ? '#195247' : '#3F9C70')
      hill(p, W * 1.02, B - 14, 90, 13, o.night ? '#1D5C50' : '#4FAE7E')
      p(0, B - 15, W, 15, o.night ? '#1C5F7A' : '#2FA3B5')
      for (let i = 0; i < W / 9; i++) { const y = (i * 5) % 13; const x = Math.round((i * 23 + t * (3 + (i % 3))) % (W + 10)) - 8; p(x, B - 14 + y, 5, 1, o.night ? '#4D97AC' : '#8FDDE0') }
    },
    mid(p, W, B, t, o) {
      // rumah panggung
      const x = W - 50
      for (let k = 0; k < 5; k++) p(x + 3 + k * 9, B - 14, 2, 14, '#6A3E20')
      p(x, B - 16, 44, 2, '#8A5428'); p(x + 4, B - 30, 36, 14, '#E08B2C'); p(x + 28, B - 30, 12, 14, '#C5721D')
      for (let y = 0; y < 10; y++) p(x + 10 - y, B - 40 + y, 24 + y * 2, 1, y % 3 === 2 ? '#0B5A50' : '#0F7A6B')
      p(x + 20, B - 42, 4, 2, '#F0C24A'); p(x + 8, B - 27, 6, 6, o.night ? '#FFE07A' : '#FFF7DE'); p(x + 11, B - 27, 1, 6, '#6A3E20'); p(x + 18, B - 28, 7, 12, '#6A3E20'); p(x + 30, B - 27, 6, 6, o.night ? '#FFE07A' : '#FFF7DE'); p(x + 33, B - 27, 1, 6, '#6A3E20')
      for (let k = 0; k < 5; k++) p(x + 40 + k * 2, B - 14 + k * 3, 6, 1, '#8A5428')
      palm(p, 8, B, 34, Math.round(Math.sin(t * 0.9))); palm(p, 20, B, 24, Math.round(Math.sin(t * 0.9 + 1)))
      // klotok
      const bx = Math.round(((t * (6 + o.boost * 30)) % (W + 60)) - 40); const by = B - 7 + (Math.sin(t * 2) > 0 ? 1 : 0)
      p(bx, by - 2, 34, 2, '#F6F1DE'); p(bx + 2, by, 30, 2, '#C4391F'); p(bx + 5, by + 2, 24, 1, '#8E2411'); p(bx + 32, by - 4, 3, 2, '#F6F1DE')
      p(bx + 6, by - 9, 20, 2, '#0F7A6B'); for (let k = 0; k < 4; k++) p(bx + 7 + k * 6, by - 7, 1, 5, '#6A3E20'); p(bx + 9, by - 6, 3, 4, '#FFD04A')
    },
    hit: (W, B) => [0, B - 18, W - 54, 18], say: 'Tok tok tok, klotok lewat!',
  },
  salju: {
    day: ['#8FA8F2', '#A5BAF5', '#BCCDF8', '#D3DFFB', '#E9F0FE'], night: ['#161B4E', '#202869', '#2E3A86', '#45539F', '#6472B4'],
    ground: ['#FFFFFF', '#C9D6FB', '#A3B4EA'], celestial: true, snow: true,
    back(p, W, B, t, o) {
      peak(p, W * 0.3, B, 44, o.night ? '#38458F' : '#7F93DE', '#F4F7FF')
      peak(p, W * 0.72, B, 56, o.night ? '#313D85' : '#7084D3', '#F4F7FF')
      peak(p, W * 1.02, B, 36, o.night ? '#38458F' : '#8C9FE4', '#F4F7FF')
      if (o.night) for (let i = 0; i < W; i += 2) { const y = 20 + Math.round(Math.sin(i / 13 + t * 0.5) * 4); p(i, y, 2, 6, i % 4 ? 'rgba(110,240,200,.30)' : 'rgba(150,200,255,.26)') }
    },
    mid(p, W, B, t, o) {
      pine(p, 10, B, 1, '#2F7A6B', '#22604F', '#FFFFFF'); pine(p, 23, B, 1, '#3A8C7A', '#2A6E5C', '#FFFFFF'); pine(p, W - 7, B, 1, '#2F7A6B', '#22604F', '#FFFFFF')
      const x = W - 50
      p(x + 4, B - 17, 30, 17, '#A85B3C'); for (let y = 0; y < 17; y += 3) p(x + 4, B - 17 + y, 30, 1, '#8A4630')
      for (let y = 0; y < 11; y++) p(x + 13 - y, B - 28 + y, 12 + y * 2, 1, y < 4 ? '#FFFFFF' : y < 6 ? '#DCE5FF' : '#C12F4E')
      p(x + 27, B - 32, 5, 9, '#7F3E2C'); p(x + 26, B - 33, 7, 2, '#FFFFFF')
      p(x + 9, B - 13, 7, 7, '#FFE07A'); p(x + 12, B - 13, 1, 7, '#6B3222'); p(x + 9, B - 10, 7, 1, '#6B3222'); p(x + 21, B - 12, 8, 12, '#C12F4E'); p(x + 27, B - 6, 1, 1, '#FFE07A')
      for (let i = 0; i < 5; i++) { const a = (t * 0.7 + i / 5) % 1; p(x + 28 + Math.round(Math.sin(a * 6 + i) * 3), B - 35 - Math.round(a * 26), 2 + Math.round(a * 3), 2 + Math.round(a * 2), `rgba(255,255,255,${(0.9 - a * 0.8).toFixed(2)})`) }
      // manusia salju
      const s = 40; disc(p, s, B - 5, 5, '#FFFFFF'); disc(p, s, B - 13, 4, '#FFFFFF'); p(s - 4, B - 19, 9, 2, '#3346C4'); p(s - 2, B - 23, 5, 4, '#3346C4'); p(s - 2, B - 14, 1, 1, '#1E2558'); p(s + 2, B - 14, 1, 1, '#1E2558'); p(s, B - 12, 4, 1, '#F08A2C'); p(s - 4, B - 10, 9, 2, '#C12F4E')
    },
    hit: (W, B) => [28, B - 25, 26, 25], say: 'Brrr, dingin tapi hemat!',
  },
  pasar: {
    day: ['#17455C', '#1F5A70', '#2B7082', '#3E8790', '#5B9E99'], night: ['#081A28', '#0D2536', '#123246', '#1A4358', '#255669'],
    ground: ['#3B6B7A', '#2B5364', '#1F4152'], celestial: true, always: true,
    back(p, W, B) {
      for (let i = 0; i < W; i += 13) { const h = 10 + ((i * 7) % 17); p(i, B - h, 12, h, '#123346'); for (let y = 3; y < h - 2; y += 4) if ((i + y) % 3) p(i + 3 + ((y * 3) % 6), B - h + y, 2, 2, '#E9B45A') }
    },
    mid(p, W, B, t, o) {
      // bianglala
      const cx = W - 32; const cy = B - 34; const R = 23
      line(p, cx, cy, cx - 12, B, '#FFD9A0', 2); line(p, cx, cy, cx + 12, B, '#FFD9A0', 2)
      for (let a = 0; a < 96; a++) { const g = (a / 96) * Math.PI * 2; p(Math.round(cx + Math.cos(g) * R), Math.round(cy + Math.sin(g) * R), 1, 1, a % 6 < 3 ? '#FF9A3D' : '#FFE9A0') }
      const col = ['#FF6F7D', '#45CDB9', '#FFD04A', '#A9C3FF', '#FF9A3D', '#7EE0A1', '#FF8FC0', '#8FE3FF']
      col.forEach((c, k) => { const g = o.spin * 0.35 + (k * Math.PI) / 4; const x = Math.round(cx + Math.cos(g) * R); const y = Math.round(cy + Math.sin(g) * R); line(p, cx, cy, x, y, '#5C8496'); p(x - 2, y, 6, 5, c); p(x - 1, y + 1, 4, 2, '#FFF7DE'); p(x - 3, y - 1, 8, 1, '#FFF7DE') })
      disc(p, cx, cy, 2, '#FFE9A0')
      // kios
      const stall = (x, a, b) => { p(x + 2, B - 14, 22, 14, '#6A3E33'); p(x + 4, B - 13, 18, 7, '#FFDf94'.toUpperCase()); p(x + 6, B - 10, 4, 4, '#E8488F'); p(x + 12, B - 11, 3, 5, '#45CDB9'); p(x + 17, B - 9, 4, 3, '#FF9A3D'); for (let k = 0; k < 7; k++) { p(x + k * 4 - 1, B - 21, 4, 6, k % 2 ? a : b); p(x + k * 4, B - 15, 2, 1, k % 2 ? a : b) } }
      stall(5, '#FF6F5B', '#FFF3DC')
      if (W > 150) stall(Math.round(W * 0.42), '#45CDB9', '#FFF3DC')
      // lampion
      for (let i = 0; i < 9; i++) { const x = Math.round(((W - 62) / 8) * i); const y = B - 46 + Math.round(Math.sin((i / 8) * Math.PI) * 8 + Math.sin(t * 1.4 + i)); p(x, y - 2, 1, 2, '#BFD3DA'); p(x - 2, y, 5, 5, i % 2 ? '#FF9A3D' : '#FF6F5B'); p(x - 1, y + 1, 2, 3, '#FFE9A0'); if (i < 8) { const nx = Math.round(((W - 62) / 8) * (i + 1)); const ny = B - 46 + Math.round(Math.sin(((i + 1) / 8) * Math.PI) * 8 + Math.sin(t * 1.4 + i + 1)); line(p, x, y - 2, nx, ny - 2, '#7FA3B3') } }
    },
    hit: (W, B) => [W - 60, B - 60, 58, 60], say: 'Yuhuu, naik bianglala!',
  },
}
