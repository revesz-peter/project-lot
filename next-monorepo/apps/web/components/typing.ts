import { useEffect, useState } from "react"
import { useMotionPreference } from "./use-motion-preference"

export function useTyping(total: number, duration: number) {
  const [position, setPosition] = useState(0)
  const reduced = useMotionPreference(false)
  useEffect(() => {
    if (reduced) return
    const start = performance.now()
    let id = 0
    function tick(now: number) {
      const next = Math.floor((now - start) * Math.max(0.075, total / duration))
      setPosition((old) => Math.max(old, next))
      if (next < total) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [total, duration, reduced])
  return [reduced ? total : position, () => setPosition(total)] as const
}
