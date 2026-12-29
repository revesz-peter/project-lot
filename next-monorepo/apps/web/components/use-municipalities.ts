import { useEffect, useState } from "react"

export type Municipality = {
  name: string
  path: string
  x: number
  y: number
  sold?: number
  sales?: number
  previous?: number
  price?: number
  rentMeter?: number
}

// Only public, immutable county snapshots are cached. Failed loads can be retried.
const snapshots = new Map<string, Promise<Municipality[]>>()
function snapshot(code: string) {
  let request = snapshots.get(code)
  if (!request) {
    request = fetch("/municipalities/" + code + ".json")
      .then((response) => {
        if (!response.ok) throw new Error("Missing county data")
        return response.json() as Promise<Municipality[]>
      })
      .catch((error) => {
        snapshots.delete(code)
        throw error
      })
    snapshots.set(code, request)
  }
  return request
}
export function useMunicipalities(code?: string) {
  const [result, setResult] = useState<{
    code: string
    towns: Municipality[] | null
  }>()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!code) return
    let active = true
    snapshot(code).then(
      (towns) => {
        if (active) setResult({ code, towns })
      },
      () => {
        if (active) setResult({ code, towns: null })
      }
    )
    return () => {
      active = false
    }
  }, [code, attempt])
  return {
    towns: result && result.code === code ? result.towns : undefined,
    reload: () => {
      setResult(undefined)
      retry((n) => n + 1)
    },
  }
}
