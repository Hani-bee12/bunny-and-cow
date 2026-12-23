// id 'piggy' dipertahankan karena dipakai di data lama; yang tampil adalah Bunny.
export const PEOPLE = [
  { id: 'piggy', name: 'Bunny', icon: '🐰', color: '#B34A76' },
  { id: 'cow', name: 'Cow', icon: '🐮', color: '#665AB0' },
]

export function getPerson(id) {
  return PEOPLE.find((p) => p.id === id) || null
}
