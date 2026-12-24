// id 'piggy' dipertahankan karena dipakai di data lama; yang tampil adalah Bunny.
export const PEOPLE = [
  { id: 'piggy', name: 'Bunny', icon: '🐰', color: '#B34A76' },
  { id: 'cow', name: 'Cow', icon: '🐮', color: '#665AB0' },
]
export const BOTH = { id: 'both', name: 'Berdua', icon: '💞', color: '#8A5794' }

let bothOn = false // menyala kalau SQL v4 sudah dijalankan
export const setBothOn = (v) => { bothOn = v }
export const isBothOn = () => bothOn
let solo = null // id kalau akun ini dipakai sendirian
export const setSolo = (id) => { solo = id }
export const isSolo = () => !!solo
export const persons = () => (solo ? PEOPLE.filter((p) => p.id === solo) : PEOPLE)
export const canBoth = () => bothOn && !solo
export const whoOptions = () => (canBoth() ? [...PEOPLE, BOTH] : persons())
export const whoDefault = () => solo || (bothOn ? 'both' : 'piggy')
export function getPerson(id) { return [...PEOPLE, BOTH].find((p) => p.id === id) || null }

// Transaksi "Berdua" ditanggung setengah-setengah.
export function splitBoth(list) {
  return list.flatMap((t) => (t.person === 'both' ? PEOPLE.map((p) => ({ ...t, person: p.id, amount: Number(t.amount) / 2 })) : [t]))
}
export const ofPerson = (list, person) => (person === 'all' ? list : splitBoth(list).filter((t) => t.person === person))
