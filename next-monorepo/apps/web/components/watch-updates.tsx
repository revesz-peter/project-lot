import { useEffect, useTransition } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw, Bell } from "lucide-react"
import { useCopy } from "./language"
import { useStored } from "@/lib/account-store"
import { useCatalogue } from "@/lib/public-catalogue"
import { changes, activity, type RentalWatch } from "@/lib/watch"
import { listingUrl } from "@/lib/publication"
import { money } from "@/lib/homes"
import { rentLabels, rentUrl } from "@/lib/rentals"
import type { Alert } from "./filters"

export function WatchUpdates() {
  const tr = useCopy()
  const feed = useCatalogue()
  const router = useRouter()
  const [refreshing, start] = useTransition()
  const [sales, save] = useStored<Alert[]>("alerts", [])
  const [rents, set] = useStored<RentalWatch[]>("rent-alerts", [])
  const [hidden] = useStored<string[]>("hidden", [])
  const updates = activity(feed, [...sales, ...rents], hidden)
  useEffect(() => {
    if (!feed) return
    if (sales.some((w) => !w.prices))
      save(
        sales.map((w) =>
          w.prices ? w : { ...w, prices: changes(feed, w, hidden).prices }
        )
      )
    if (rents.some((w) => !w.prices))
      set(
        rents.map((w) =>
          w.prices ? w : { ...w, prices: changes(feed, w).prices }
        )
      )
  }, [feed, sales, rents, save, set, hidden])
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) start(() => router.refresh())
    }
    const interval = setInterval(refresh, 60000)
    window.addEventListener("focus", refresh)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", refresh)
    }
  }, [router])
  function acknowledge() {
    if (!feed) return
    if (sales.length)
      save(
        sales.map((w) => ({ ...w, prices: changes(feed, w, hidden).prices }))
      )
    if (rents.length)
      set(rents.map((w) => ({ ...w, prices: changes(feed, w).prices })))
  }
  return (
    <section className="alert-stream stack">
      <div className="actions">
        <strong>
          {tr("Újdonságok", "Updates")} · {updates.length}
        </strong>
        <button
          className="chip"
          disabled={refreshing}
          onClick={() => start(() => router.refresh())}
        >
          <RefreshCw size={15} />
          {tr("Frissítés", "Refresh")}
        </button>
      </div>
      <p className="note">
        {tr(
          "Itt látod az új találatokat és az árcsökkenéseket. A mintahirdetések és a saját hirdetéseid nem küldenek értesítést.",
          "New matches and price drops appear here. Samples and your own listings are excluded."
        )}
      </p>
      {!feed && (
        <p role="alert">
          {tr(
            "Frissíts az értesítések betöltéséhez.",
            "Refresh to load alerts."
          )}
        </p>
      )}
      {updates.map((u) => (
        <a key={u.id} href={listingUrl(u.id)} className="update-link">
          <strong>
            {u.previous
              ? tr("Árcsökkenés", "Price drop")
              : tr("Új találat", "New match")}
          </strong>
          <span>{u.name}</span>
          <span>
            {u.previous && <del>{money(u.previous)}</del>} {money(u.amount)}
            {u.rent && tr("/hó", "/month")}
          </span>
        </a>
      ))}
      {updates.length > 0 && (
        <button className="chip" onClick={acknowledge}>
          {tr("Mindet olvasottnak jelölöm", "Mark all as read")}
        </button>
      )}
      {!!rents.length && (
        <h2>
          {tr("Albérletfigyelők", "Rental alerts")} · {rents.length}
        </h2>
      )}
      {rents.map((w) => (
        <article key={w.url} className="watch-card">
          <a className="inline" href={rentUrl(w.filters)}>
            <Bell size={16} />
            {rentLabels(w.filters) ||
              tr("Minden kiadó ingatlan", "All rentals")}
          </a>
          <div className="controls">
            <button
              className="inline"
              disabled={!feed}
              onClick={() =>
                set(
                  rents.map((x) =>
                    x === w
                      ? {
                          ...w,
                          paused: !w.paused,
                          prices: changes(feed, w).prices,
                        }
                      : x
                  )
                )
              }
            >
              {w.paused ? tr("Folytatás", "Resume") : tr("Szünet", "Pause")}
            </button>
            <button
              className="inline"
              onClick={() => set(rents.filter((x) => x !== w))}
            >
              {tr("Törlés", "Delete")}
            </button>
          </div>
        </article>
      ))}
    </section>
  )
}
