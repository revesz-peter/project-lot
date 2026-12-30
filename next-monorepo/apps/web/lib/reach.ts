import type { Ad } from "./seller"

// Buyer groups below five people are null. Larger groups are rounded down to fives.
export type Report = {
  views: Record<string, number>
  today: string
  saves: number
  enquiries: number
  visits: number
  buyers: number | null
  reachable: number | null
  soon: number | null
  prices: { amount: number; buyers: number | null }[]
  sent: boolean
  delivered: number | null
}
export type Offer = {
  id: string
  listing: string
  name: string
  amount: number
  previous: number | null
  rent: boolean
}

// Zero-filled daily views, oldest first, for the period and the one before it.
export function viewSeries(report: Report, days = 30) {
  const end = Date.parse(report.today)
  const at = (ago: number) => {
    const day = new Date(end - ago * 86400000).toISOString().slice(0, 10)
    return { day, count: report.views[day] ?? 0 }
  }
  const series = Array.from({ length: days }, (_, i) => at(days - 1 - i))
  const previous = Array.from({ length: days }, (_, i) => at(2 * days - 1 - i))
  const sum = (rows: { count: number }[]) =>
    rows.reduce((n, r) => n + r.count, 0)
  return { series, total: sum(series), previous: sum(previous) }
}

export type Improvement = "photos" | "plan" | "description" | "features"
export function improvements(ad: Ad): Improvement[] {
  const list: Improvement[] = []
  if (ad.photos.length < 5) list.push("photos")
  if (!ad.floorPlan) list.push("plan")
  if (ad.description.trim().length < 200) list.push("description")
  if (!ad.features.length) list.push("features")
  return list
}
