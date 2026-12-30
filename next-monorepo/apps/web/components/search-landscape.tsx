"use client"

import { useEffect, useRef } from "react"
import { useMotionPreference } from "./use-motion-preference"

export function SearchLandscape() {
  const scene = useRef<HTMLDivElement>(null)
  const reduced = useMotionPreference(true)
  useEffect(() => {
    const layer = scene.current
    const hero = layer?.parentElement
    if (!layer || !hero || reduced) return

    let frame = 0
    const reset = () => {
      cancelAnimationFrame(frame)
      frame = 0
      layer.style.removeProperty("--dx")
      layer.style.removeProperty("--dy")
    }
    const follow = (event: PointerEvent) => {
      if (event.pointerType === "touch" || frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const rect = layer.getBoundingClientRect()
        layer.style.setProperty(
          "--dx",
          String((event.clientX - rect.left) / rect.width - 0.5)
        )
        layer.style.setProperty(
          "--dy",
          String(Math.min(1, (event.clientY - rect.top) / rect.height) - 0.5)
        )
      })
    }
    hero.addEventListener("pointermove", follow)
    hero.addEventListener("pointerleave", reset)
    hero.addEventListener("pointercancel", reset)
    return () => {
      hero.removeEventListener("pointermove", follow)
      hero.removeEventListener("pointerleave", reset)
      hero.removeEventListener("pointercancel", reset)
      reset()
    }
  }, [reduced])

  return (
    <div ref={scene} className="search-landscape with-tiles" aria-hidden="true">
      <div className="tile-light" />
    </div>
  )
}
