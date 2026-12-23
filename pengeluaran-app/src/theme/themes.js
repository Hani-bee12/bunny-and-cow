// Tiap tema = satu tempat tinggal Bunny & Cow. Warna UI + adegan pixel-nya.
export const THEMES = [
  {
    id: 'senja', name: 'Kereta Senja', desc: 'Stasiun kecil waktu matahari turun',
    vars: { page: '#FAEEEA', page2: '#F0DAD3', surface: '#FFFCFA', tint: '#F8EEEA', line: '#E8D3CB', ink: '#432740', ink2: '#715569', ink3: '#7F6377', primary: '#9C3F6B', primaryD: '#742B4E', onPrimary: '#FFFFFF', primarySoft: '#F4DEE6', second: '#F0B467', secondD: '#C98B3E', onSecond: '#40260A', secondSoft: '#FCEBCF', income: '#2A6B58', incomeSoft: '#DFEEE8', expense: '#AD3323', expenseSoft: '#FAE3DD', alloc: '#5F519E', allocSoft: '#E9E5F5', warn: '#80530F', warnSoft: '#FBEBCB' },
  },
  {
    id: 'ladang', name: 'Ladang Pagi', desc: 'Kincir angin dan lumbung merah',
    vars: { page: '#F5F1DF', page2: '#E6DFC1', surface: '#FFFEF8', tint: '#F5F2E4', line: '#DDD6B6', ink: '#33301F', ink2: '#615B43', ink3: '#6E6850', primary: '#476E35', primaryD: '#345427', onPrimary: '#FFFFFF', primarySoft: '#DFEAD3', second: '#EDB04E', secondD: '#C08527', onSecond: '#3B2706', secondSoft: '#FBEBC6', income: '#33693A', incomeSoft: '#DFEBD6', expense: '#A23F26', expenseSoft: '#F8E2D9', alloc: '#2F6684', allocSoft: '#DCEAF1', warn: '#7C530C', warnSoft: '#FAE9BF' },
  },
  {
    id: 'sungai', name: 'Tepi Sungai', desc: 'Rumah panggung dan perahu klotok',
    vars: { page: '#E6F2ED', page2: '#CBE1D7', surface: '#FBFFFD', tint: '#EDF6F2', line: '#C6DCD2', ink: '#18403B', ink2: '#44665F', ink3: '#507069', primary: '#1F6F64', primaryD: '#135048', onPrimary: '#FFFFFF', primarySoft: '#D2E9E2', second: '#EDB258', secondD: '#BF8630', onSecond: '#3B2706', secondSoft: '#FBEBCB', income: '#1C684F', incomeSoft: '#D6ECE1', expense: '#9F3C46', expenseSoft: '#F7E1E1', alloc: '#3D5F96', allocSoft: '#DEE8F5', warn: '#79510F', warnSoft: '#FAEAC8' },
  },
  {
    id: 'salju', name: 'Kampung Salju', desc: 'Pondok hangat di kaki gunung',
    vars: { page: '#EBEEF9', page2: '#D4DBF0', surface: '#FDFDFF', tint: '#F0F3FC', line: '#CFD7EC', ink: '#282F58', ink2: '#555D86', ink3: '#626A91', primary: '#4A59AE', primaryD: '#35418A', onPrimary: '#FFFFFF', primarySoft: '#DFE4F7', second: '#F0B79A', secondD: '#C78766', onSecond: '#43210F', secondSoft: '#FBE8DE', income: '#286A65', incomeSoft: '#DBEDEB', expense: '#A33A55', expenseSoft: '#F7E1E7', alloc: '#6B4E9C', allocSoft: '#EAE3F5', warn: '#7B500F', warnSoft: '#FAEACC' },
  },
  {
    id: 'pasar', name: 'Pasar Malam', desc: 'Bianglala dan lampion, mode gelap', dark: true,
    vars: { page: '#15232D', page2: '#2B3F4C', surface: '#1E303C', tint: '#283D4A', line: '#354D5B', ink: '#F3EADC', ink2: '#B9C6CB', ink3: '#A2B2B9', primary: '#EFAE70', primaryD: '#BF8047', onPrimary: '#33200D', primarySoft: '#46403B', second: '#86C9BC', secondD: '#55998C', onSecond: '#0C2C27', secondSoft: '#2A4A4A', income: '#86D0B4', incomeSoft: '#264740', expense: '#F0A2A2', expenseSoft: '#4C3640', alloc: '#B3C2EE', allocSoft: '#33425F', warn: '#F0C985', warnSoft: '#453D2E' },
  },
]

const KEY = 'bc_theme'
export const getTheme = (id) => THEMES.find((t) => t.id === id) || THEMES[0]
export function savedThemeId() {
  try { return getTheme(localStorage.getItem(KEY)).id } catch { return THEMES[0].id }
}
export function applyTheme(id) {
  const t = getTheme(id)
  const root = document.documentElement
  for (const [k, v] of Object.entries(t.vars)) root.style.setProperty(`--${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, v)
  root.style.colorScheme = t.dark ? 'dark' : 'light'
  root.dataset.place = t.id
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.vars.primary)
  try { localStorage.setItem(KEY, t.id) } catch { /* mode privat */ }
}
