import { useState, useCallback, useEffect, useRef } from "react"
import { useAccount } from "@/lib/account-store"
import { useCopy } from "./language"

export function useWorkflow<T>(resource: string, enabled = true) {
  const { user } = useAccount()
  const tr = useCopy()
  const [data, set] = useState<T>()
  const [error, warn] = useState("")
  const [busy, wait] = useState(false)
  const generation = useRef(0)
  const sending = useRef(false)
  const request = useCallback(
    async (body?: Record<string, unknown>) => {
      if (!user || sending.current) return
      if (body) {
        sending.current = true
        wait(true)
      }
      const seq = ++generation.current
      try {
        const response = await fetch("/api/listings?" + resource, {
          method: body ? "POST" : "GET",
          cache: "no-store",
          headers: { "x-account": user.id, "Content-Type": "application/json" },
          body: body ? JSON.stringify(body) : undefined,
        })
        const result = await response.json()
        if (seq !== generation.current) return
        if (!response.ok) throw Error(result.error)
        set(result as T)
        warn("")
        return result as T
      } catch (e) {
        if (seq !== generation.current) return
        warn((e as Error).message || "failed")
      } finally {
        if (body) {
          sending.current = false
          wait(false)
        }
      }
    },
    [user, resource]
  )
  useEffect(() => {
    if (!enabled) return
    void request()
    const refresh = () => {
      if (!document.hidden) void request()
    }
    window.addEventListener("focus", refresh)
    const timer = setInterval(refresh, 45000)
    return () => {
      ++generation.current
      window.removeEventListener("focus", refresh)
      clearInterval(timer)
    }
  }, [request, enabled])
  const messages: Record<string, string> = {
    conflict: tr(
      "Időközben változás történt. Frissítsd az adatokat.",
      "Something changed. Refresh and try again."
    ),
    blocked: tr(
      "Ebben a beszélgetésben most nem lehet üzenetet küldeni.",
      "Messages can’t be sent in this conversation."
    ),
    suspended: tr(
      "A fiókodat felfüggesztettük. Most nem küldhetsz üzenetet.",
      "Your account is suspended. You can’t send messages."
    ),
    limit: tr("Elérted a korlátot.", "Limit reached."),
    date: tr(
      "Válassz jövőbeli időpontot egy éven belül.",
      "Choose a future time within a year."
    ),
    verify: tr("Erősítsd meg az e-mail-címedet.", "Verify your email address."),
    invite: tr(
      "A kód érvénytelen, lejárt vagy másik fiókhoz tartozik.",
      "The code is invalid, expired or for a different account."
    ),
  }
  return {
    data,
    request,
    error: error
      ? (messages[error] ??
        tr(
          "Nem sikerült. Frissíts és próbáld újra.",
          "Could not complete the request. Refresh and retry."
        ))
      : "",
    busy,
    user,
  }
}
