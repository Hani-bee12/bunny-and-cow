import { formatRupiah as rp, formatRupiahShort as rs } from '../lib/format'

// Dua gaya bicara: manis dan pedas. Keduanya selalu pakai angka asli.
const say = (tone, manis, pedas) => (tone === 'pedas' ? pedas : manis)

export const guessLine = (s, guess, tone) => {
  const off = s.expense ? Math.abs(guess - s.expense) / s.expense : 0
  const cmp = s.before ? ` ${s.expense >= s.before ? 'Naik' : 'Turun'} ${Math.round(Math.abs(s.expense / s.before - 1) * 100)}% dari ${s.beforeLabel}.` : ''
  if (off <= 0.1) return say(tone, 'Hampir tepat! Kalian kenal banget dompet sendiri.', 'Nyaris tepat. Jadi kalian sadar ya waktu ngabisinnya.') + cmp
  if (guess < s.expense) return say(tone, `Selisih ${rs(s.expense - guess)}. Wajar, yang kecil-kecil memang suka lupa.`, `Meleset ${rs(s.expense - guess)}. Yang "cuma dikit" itu ternyata banyak.`) + cmp
  return say(tone, `Ternyata lebih hemat ${rs(guess - s.expense)} dari dugaan. Hebat!`, `Lebih sedikit ${rs(guess - s.expense)} dari tebakan. Seburuk itu ya kalian menilai diri sendiri?`) + cmp
}
export const balloonLine = (s, tone) => {
  const c = s.cats[0]; const p = Math.round((c.value / s.expense) * 100)
  return say(tone, `${c.name} jadi balon terbesar, ${p}% dari semua belanja. Semoga semuanya berkesan.`, `${p}% belanja lari ke ${c.name}. Balonnya besar, dompetnya kempes.`)
}
export const rideLine = (s, tone) => {
  const p = s.series[s.peak]; const n = p.top?.note ? `, paling besar ${p.top.note}` : ''
  return say(tone, `Puncaknya ${p.label}: ${rs(p.value)}${n}. Setelah itu landai lagi, kok.`, `${p.label}, ${rs(p.value)} melayang${n}. Yang teriak dompetnya.`)
}
export const tugLine = (s, pick, tone) => {
  const [a, b] = s.people; const w = a.value >= b.value ? a : b; const l = w === a ? b : a
  const p = Math.round((w.value / (a.value + b.value || 1)) * 100)
  if (Math.abs(a.value - b.value) / (a.value + b.value || 1) < 0.04) return 'Hampir seri! Belanjanya sama kuat.'
  return `${pick === w.id ? 'Tebakan benar.' : `Salah, ternyata ${w.name}.`} ${say(tone, `${w.name} belanja ${p}%, ${l.name} sisanya. Tetap satu tim ya.`, `${w.name} pegang ${p}% belanja. ${l.name}, boleh minta traktir.`)}`
}
export const clawLine = (s, tone) => {
  const p = Math.round((s.big.amount / s.expense) * 100)
  return say(tone, `Belanja terbesar kalian, ${p}% dari total. Semoga sepadan.`, `Satu transaksi, ${p}% dari total. Capitnya saja keberatan.`)
}
export const LEVELS = [[30, 'Juara pasar'], [20, 'Kuat'], [10, 'Lumayan'], [0.01, 'Pemanasan'], [0, 'Belum nabung']]
export const powerLine = (s, tone) => {
  const r = Math.round(s.saveRate)
  if (!s.income) return 'Belum ada pemasukan tercatat, jadi kekuatan menabungnya belum bisa diukur.'
  if (r >= 20) return say(tone, `${rp(s.alloc)} ditabung, ${r}% dari pemasukan. Lonceng berbunyi!`, `${r}% ditabung. Oke, kali ini nggak ada yang bisa dihina.`)
  const need = Math.max(0, s.income * 0.2 - s.alloc)
  return say(tone, `${r}% ditabung. Tambah ${rs(need)} lagi, loncengnya bunyi di 20%.`, `Cuma ${r}%. Kurang ${rs(need)} lagi supaya loncengnya nggak gengsi bunyi.`)
}
