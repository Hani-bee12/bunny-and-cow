// Bunyi blip pixel kecil lewat WebAudio, tanpa file audio.
let ctx
const KEY = 'bc_sound'
let on = (() => { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } })()
export const soundOn = () => on
export function setSound(v) { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off') } catch { /* abaikan */ } if (v) play('coin') }
const NOTES = {
  tap: [[520, 0, 0.035]],
  hop: [[420, 0, 0.05], [640, 0.05, 0.07]],
  trick: [[392, 0, 0.06], [494, 0.07, 0.06], [587, 0.14, 0.06], [784, 0.21, 0.1]],
  coin: [[988, 0, 0.06], [1319, 0.07, 0.16]],
  tear: [[180, 0, 0.05], [240, 0.05, 0.05], [320, 0.1, 0.05], [430, 0.15, 0.08]],
  pop: [[700, 0, 0.03], [220, 0.03, 0.06]],
  drum: [[130, 0, 0.05], [130, 0.14, 0.05], [130, 0.26, 0.05], [130, 0.36, 0.05], [165, 0.44, 0.08]],
  wipe: [[300, 0, 0.05], [220, 0.06, 0.07]],
  bell: [[1568, 0, 0.3], [1568, 0.22, 0.3], [2093, 0.44, 0.5]],
  oops: [[260, 0, 0.09], [196, 0.1, 0.14]],
}
export function play(name) {
  if (!on) return
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    for (const [f, at, len] of NOTES[name] || []) {
      const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime + at
      o.type = 'square'; o.frequency.value = f
      g.gain.setValueAtTime(name === 'tap' ? 0.012 : 0.03, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02)
    }
  } catch { /* perangkat tanpa audio */ }
}
export const buzz = (ms = 12) => { try { navigator.vibrate?.(ms) } catch { /* abaikan */ } }
export function celebrate() { play('coin'); buzz(25); window.dispatchEvent(new Event('bc:coin')) }
