import { useEffect, useRef, useState } from 'react'

// Angka yang berhitung naik halus saat nilai berubah.
export default function CountUp({ value, format = (v) => String(v), duration = 700 }) {
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const start = performance.now()
    const a = from.current
    const b = Number(value) || 0
    let raf
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      const v = a + (b - a) * eased
      setShown(v)
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = b
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); from.current = b }
  }, [value, duration])
  return <>{format(Math.round(shown))}</>
}
