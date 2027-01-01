"use client"

import { useEffect, useRef } from "react"
import { useCopy } from "./language"

export function BetaBadge() {
  const tr = useCopy()
  const box = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = (e: Event) => {
      const details = box.current
      if (!details?.open) return
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return
        details.querySelector("summary")?.focus()
      } else if (e.target instanceof Node && details.contains(e.target)) return
      details.open = false
    }
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", close)
    }
  }, [])
  return (
    <details className="beta" ref={box}>
      <summary>{tr("Béta", "Beta")}</summary>
      <div>
        <strong>{tr("Nyílt béta", "Open beta")}</strong>
        <p>
          {tr(
            "Az ingatlan1 új, és most minden elérhető funkciója ingyenes. A mintahirdetéseket külön jelöljük.",
            "ingatlan1 is new, and everything available now is free. Sample listings are labelled."
          )}
        </p>
      </div>
    </details>
  )
}
