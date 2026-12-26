import { useSyncExternalStore } from "react"

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback)
  return () => window.removeEventListener("storage", callback)
}

export function useLocal<T>(key: string, initial: T) {
  const name = "ingatlan1:" + key
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(name)
      } catch {
        return null
      }
    },
    () => null
  )
  let value = initial
  if (raw !== null) {
    try {
      value = JSON.parse(raw) as T
    } catch {
      /* Ignore invalid local data. */
    }
  }
  function save(next: T) {
    return storeLocal(key, next)
  }
  return [value, save] as const
}

// Used when a guest signs in and their shortlist follows them to the demo account.
export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem("ingatlan1:" + key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function storeLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem("ingatlan1:" + key, JSON.stringify(value))
    window.dispatchEvent(new Event("storage"))
    return true
  } catch {
    window.alert("A böngésző nem engedélyezi a helyi mentést.")
    return false
  }
}
