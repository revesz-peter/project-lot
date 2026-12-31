import { market } from "./district-market"
import { rentPlace } from "./rentals"
import type { Ad } from "./seller"

// District asking-price median times floor area. The source covers Budapest
// flats only, so every other home has no estimate instead of a guess.
export function homeValue(ad: Ad) {
  const { district } = rentPlace(ad)
  const row = market.find((r) => r.name === district + " kerület")
  const size = +ad.size
  if (ad.kind !== "Lakás" || !row || !(size > 0)) return
  const meter = ad.lease ? row.rentMeter : row.price * 1000
  const step = ad.lease ? 5000 : 1e6
  return {
    area: row.name,
    meter,
    amount: Math.round((meter * size) / step) * step,
    listings: ad.lease ? row.rentCount : row.saleCount,
  }
}
