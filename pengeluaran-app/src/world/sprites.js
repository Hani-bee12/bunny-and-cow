// Sprite pixel. Satu huruf = satu piksel, titik = transparan.
export const BUNNY = [
  '....KK....KK....',
  '...KWWK..KWWK...',
  '...KWPK..KPWK...',
  '...KWPK..KPWKYY.',
  '...KWPK..KPYYOYY',
  '...KWWKKKKWWYYY.',
  '..KWWWWWWWWWWK..',
  '.KWWWWWWWWWWWWK.',
  '.KWWEWWWWWWEWWK.',
  '.KWWEWWNNWWEWWK.',
  '.KPPWWWWWWWWPPK.',
  '.KWWWWWWWWWWWWK.',
  '..KKWWWWWWWWKK..',
  '...KRRRRRRRRK...',
  '..KWRRRYYRRRWK..',
  '..KWRRRRRRRRWK..',
  '...KRRRRRRRRK...',
  '...KDDDDDDDDK...',
  '....KWK..KWK....',
  '....KKK..KKK....',
]
export const COW = [
  '..KK..........KK..',
  '..KHK........KHK..',
  '..KHHKKKKKKKKHHK..',
  '.KKKWWWWWWSSSSKKK.',
  'KWWKWWWWWWSSSSKSSK',
  'KWPKWWWWWWWSSSKPSK',
  '.KKKWEWWWWWWEWKKK.',
  '...KWEWWWWWWEWK...',
  '...KWWWWWWWWWWK...',
  '...KMMMMMMMMMMK...',
  '..KMMMNMMMMNMMMK..',
  '..KMMMMMMMMMMMMK..',
  '...KKMMMMMMMMKK...',
  '...KBBBBYYBBBBK...',
  '..KWBBBBYYBBBBWK..',
  '..KWBBBBBBBBBBWK..',
  '...KBBBBBBBBBBK...',
  '...KCCCCCCCCCCK...',
  '....KWWK..KWWK....',
  '....KKKK..KKKK....',
]
export const PAL = {
  K: '#5A3350', W: '#FFFFFF', P: '#FFB3CB', E: '#4A2440', N: '#EE6F97',
  R: '#E8488F', D: '#C22D72', Y: '#FFD04A', O: '#E89A1C',
  H: '#FFE7B8', S: '#8C6BD8', M: '#FFC9D3', B: '#5B7BE0', C: '#3F5CBD',
}
export const COIN = ['.OO.', 'OYYO', 'OYYO', '.OO.']

// Sprite -> daftar kotak {x,y,w,c} (piksel sebaris digabung)
export function runs(sprite, pal = PAL) {
  const out = []
  sprite.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let w = 1
      while (row[x + w] === ch) w += 1
      if (ch !== '.') out.push({ x, y, w, c: pal[ch] })
      x += w
    }
  })
  return out
}
export const spriteOf = (id) => (id === 'cow' ? COW : BUNNY)
