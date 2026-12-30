import { matches, type Filters } from "./search"
import { catalogHome, fitsRental, isRental, type RentSearch } from "./rentals"
import type { Catalogue } from "./publication"

// Keep the last acknowledged price in whole forints, not a copy of the listing.
export type Baseline = Record<string, number>
export type RentalWatch = {
  url: string
  filters: RentSearch
  seen: string[]
  prices?: Baseline
  paused?: boolean
}
export type Watch = { prices?: Baseline; paused?: boolean } & (
  { url: string; filters: RentSearch } | { filters: Filters }
)

export function changes(
  feed: Catalogue | null,
  w: Watch,
  hidden: string[] = []
) {
  const prices: Baseline = {}
  const updates = []
  for (const ad of feed?.listings ?? []) {
    if (feed?.mine.some((m) => m.id === ad.id)) continue
    const rent = isRental(ad)
    if ("url" in w) {
      if (!rent || !fitsRental(ad, w.filters)) continue
    } else if (
      rent ||
      hidden.includes(ad.id) ||
      !matches(catalogHome(ad), w.filters) ||
      (w.filters.follow && ad.soon)
    )
      continue
    const amount = Math.round(Number(ad.cost) * (rent ? 1 : 1e6))
    prices[ad.id] = amount
    const previous = w.prices?.[ad.id]
    if (!w.paused && w.prices && (previous === undefined || amount < previous))
      updates.push({
        id: ad.id,
        name: [ad.city, ad.area, ad.size + " m²"].filter(Boolean).join(" · "),
        previous,
        amount,
        rent,
      })
  }
  return { prices, updates }
}
export function activity(
  feed: Catalogue | null,
  watches: Watch[],
  hidden: string[]
) {
  const byId = new Map<string, ReturnType<typeof changes>["updates"][number]>()
  for (const w of watches) {
    for (const u of changes(feed, w, hidden).updates) {
      if (!byId.has(u.id) || u.previous) byId.set(u.id, u)
    }
  }
  return [...byId.values()]
}
