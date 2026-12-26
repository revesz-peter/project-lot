import { useSyncExternalStore } from "react"

const motionQuery = "(prefers-reduced-motion: reduce)"
function subscribeToMotion(update: () => void) {
  const preference = window.matchMedia(motionQuery)
  preference.addEventListener("change", update)
  return () => preference.removeEventListener("change", update)
}

export function useMotionPreference(serverDefault: boolean) {
  return useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(motionQuery).matches,
    () => serverDefault
  )
}
