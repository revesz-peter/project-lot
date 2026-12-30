import { homes, money, photo } from "./homes"
import { environment, areaOf, journey, unpackTrip } from "./neighborhood"
import { furnishings, sample, type Ad, type Lease } from "./seller"
import {
  districtNames,
  normalize,
  parse,
  fromParams,
  matchesPlace,
  type Filters,
} from "./search"

export type Rental = Ad & { lease: Lease; featured?: boolean }
export const isRental = (ad: Ad): ad is Rental => !!ad.lease
export function costs(ad: Ad, terms: Lease) {
  const rent = Number(ad.cost)
  const deposit = rent * terms.deposit
  return {
    rent,
    deposit,
    upfront: rent + deposit,
    monthly: rent + terms.common + terms.utilities,
  }
}
export const defaultLease: Lease = {
  deposit: 2,
  months: 12,
  available: "",
  common: 0,
  utilities: 0,
  furnished: "Bútorozatlan",
  pets: false,
}
function example(
  id: string,
  rent: number,
  pets: boolean,
  furnished: Lease["furnished"],
  deposit: number,
  months: number,
  available = ""
): Rental {
  const index = homes.findIndex((h) => h.id === id)
  const h = homes[index]
  if (!h) throw new Error("Missing sample home " + id)
  return {
    ...sample(index),
    id: "rent-" + h.id,
    soon: false,
    cost: String(rent),
    lease: {
      district: h.district,
      pets,
      furnished,
      deposit,
      months,
      available,
      common: h.common,
      utilities: h.utilities,
    },
  }
}
export const rentalExamples = [
  example("lagymanyos", 335000, true, "Bútorozott", 2, 12),
  example("csepel", 155000, false, "Bútorozatlan", 2, 12),
  example("kelenfold", 245000, false, "Részben bútorozott", 1, 6),
  example("ujlipotvaros", 300000, true, "Bútorozott", 2, 6, "2027-02-01"),
  example("erd", 350000, true, "Bútorozatlan", 2, 12),
  example("belvaros", 240000, false, "Bútorozott", 1, 3),
  example("sasad", 395000, true, "Bútorozatlan", 2, 12, "2027-03-01"),
  example("budaliget", 690000, true, "Részben bútorozott", 2, 12),
  example("balatonfured", 370000, false, "Bútorozott", 1, 3),
  example("obuda", 245000, true, "Bútorozott", 2, 12),
  example("palotanegyed", 185000, false, "Bútorozatlan", 2, 12),
  example("ujpest", 175000, true, "Bútorozott", 2, 12),
  example("zuglo", 225000, false, "Részben bútorozott", 2, 12),
  example("vizivaros", 270000, false, "Bútorozott", 2, 12),
  example("kispest", 205000, true, "Részben bútorozott", 2, 12),
  example("terezvaros", 305000, false, "Bútorozott", 2, 12),
  example("ujpalota", 165000, false, "Bútorozatlan", 1, 12),
  example("ferencvaros", 235000, true, "Részben bútorozott", 2, 12),
  example("nemetvolgy", 335000, false, "Bútorozott", 2, 12),
  example("matyasfold", 230000, false, "Bútorozott", 2, 12),
  example("rakoskeresztur", 200000, true, "Bútorozatlan", 2, 12),
  example("havanna", 160000, false, "Részben bútorozott", 2, 12),
  example("pesterzsebet", 145000, false, "Bútorozatlan", 1, 12),
  example("soroksar", 185000, false, "Részben bútorozott", 2, 12),
  example("erzsebetvaros", 180000, true, "Bútorozott", 2, 12),
  example("angyalfold", 275000, false, "Bútorozott", 2, 12),
  example("gazdagret", 250000, true, "Bútorozatlan", 2, 12),
]
export type RentSearch = Pick<
  Filters,
  | "place"
  | "kind"
  | "size"
  | "rooms"
  | "trip"
  | "balcony"
  | "garden"
  | "lift"
  | "quiet"
  | "metro"
  | "garage"
  | "plan"
> & {
  rentMin?: number
  rentMax?: number
  totalMax?: number
  depositMax?: number
  months?: number
  pets?: boolean
  furnished?: Lease["furnished"]
  by?: string
}
export function readRent(params: Pick<URLSearchParams, "get">): RentSearch {
  const {
    place,
    kind,
    size,
    rooms,
    trip,
    balcony,
    garden,
    lift,
    quiet,
    metro,
    garage,
    plan,
  } = fromParams(params)
  const f: RentSearch = {
    place,
    kind,
    size,
    rooms,
    trip,
    balcony,
    garden,
    lift,
    quiet,
    metro,
    garage,
    plan,
  }
  for (const key of [
    "rentMin",
    "rentMax",
    "totalMax",
    "depositMax",
    "months",
  ] as const) {
    const v = params.get(key)
    if (v && Number.isFinite(+v) && +v >= 0) f[key] = +v
  }
  if (params.get("pets") === "true") f.pets = true
  f.furnished = furnishings.find((v) => v === params.get("furnished"))
  const day = params.get("by")
  if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) f.by = day
  return f
}
export function rentUrl(f: RentSearch = {}, q = "", saved = false) {
  const params = new URLSearchParams({ view: "kiado" })
  for (const [k, v] of Object.entries(f).sort(([a], [b]) => a.localeCompare(b)))
    if (v !== false && v !== undefined && v !== "") params.set(k, String(v))
  if (q) params.set("q", q)
  if (saved) params.set("saved", "1")
  return "?" + params
}
export function parseRent(text: string): RentSearch {
  const s = normalize(text)
  const basic = parse(text)
  const f = sharedFilters(basic)
  const budget = s.match(
    /(?:(\d{2,3})\s*[-–]\s*)?(\d{1,4}(?:[.,]\d+)?)\s*(?:ezer|e\s*ft|k\b|e(?=ig|\b)|millio)|\b(\d{2,3}[ .]?\d{3}|\d{7})\s*(?:ft|forint|[- ]?ig|$)/
  )
  if (budget) {
    const value = budget[3]
      ? Number(budget[3].replace(/[ .]/g, ""))
      : Math.round(
          Number(budget[2]) * (budget[0].includes("millio") ? 1e6 : 1000)
        )
    if (budget[1]) f.rentMin = +budget[1] * 1000
    if (
      /rezsivel|osszesen|teljes havi|mindennel|with utilities|including utilities|all.in|total budget/.test(
        s
      )
    )
      f.totalMax = value
    else if (
      /tol\b/.test(s.slice((budget.index ?? 0) + budget[0].length).slice(0, 9))
    )
      f.rentMin = value
    else f.rentMax = value
  }
  if (
    /kisallat|allatbarat|kuty|macska|cica|pet[- ]friendly|pets welcome|\b(?:dog|cat)s?\b/.test(
      s
    ) &&
    !/kisallat nelkul/.test(s)
  )
    f.pets = true
  if (/butorozatlan|butor nelkul|unfurnished/.test(s))
    f.furnished = "Bútorozatlan"
  else if (/reszben butor|partly furnished/.test(s))
    f.furnished = "Részben bútorozott"
  else if (/butorozott|furnished/.test(s)) f.furnished = "Bútorozott"
  const deposit = s.match(
    /(\d{1,2})[ -]*(?:havi?|honap(?:os)?|months?)[ -]*(?:kaucio|deposit)/
  )
  if (deposit) f.depositMax = Number(deposit[1])
  const months = s
    .replace(deposit?.[0] ?? "", "")
    .match(/(\d+)\s*(?:honap|ho\b|months?)/)
  if (months) f.months = +months[1]!
  if (/azonnal|available now/.test(s)) f.by = today()
  const date = s.match(/\b(20\d\d-\d\d-\d\d)/)
  if (date) f.by = date[1]
  return f
}
export function today() {
  const d = new Date()
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-")
}
export function rentPlace(a: Ad) {
  const city =
    normalize(a.city.trim()) === "budapest" ? "Budapest" : a.city.trim()
  const area = a.area.trim()
  const district =
    city === "Budapest"
      ? (a.lease?.district ??
        a.district ??
        districtNames
          .find((n) => normalize(n) === normalize(area))
          ?.split(" ")[0])
      : undefined
  return { city, area, district }
}
export function linkedPlan(a: Ad) {
  const base = homes[a.seed ?? -1]
  return !a.floorPlan &&
    base?.layout &&
    base.photos.every((p, i) => photo(p) === a.photos[i])
    ? base
    : undefined
}
export function hasAreaData(area: string) {
  return (
    districtNames.includes(area) ||
    ["Érd", "Siófok", "Balatonfüred"].includes(area)
  )
}
export function fitsRental(a: Rental, f: RentSearch) {
  const l = a.lease
  const { monthly, rent } = costs(a, l)
  const area = areaOf(rentPlace(a))
  const trip = unpackTrip(f.trip)
  return (
    !a.paused &&
    matchesPlace(rentPlace(a), f.place) &&
    (!f.kind || a.kind === f.kind) &&
    +a.size >= (f.size ?? 0) &&
    +a.rooms >= (f.rooms ?? 0) &&
    rent >= (f.rentMin ?? 0) &&
    rent <= (f.rentMax ?? Infinity) &&
    monthly <= (f.totalMax ?? Infinity) &&
    (!f.pets || l.pets) &&
    (!f.furnished || l.furnished === f.furnished) &&
    l.deposit <= (f.depositMax ?? Infinity) &&
    (!f.months || l.months <= f.months) &&
    (!f.by || !l.available || l.available <= f.by) &&
    (!f.quiet || (hasAreaData(area) && environment(area).noise <= 55)) &&
    (!trip || (journey(area, trip.hub, trip.mode) ?? Infinity) <= trip.limit) &&
    (!f.plan || !!a.floorPlan || !!linkedPlan(a)) &&
    (!f.balcony || a.features.includes("Erkély")) &&
    (!f.garden || a.features.includes("Kert")) &&
    (!f.garage || a.features.includes("Garázs")) &&
    (!f.lift || a.features.includes("Lift")) &&
    (!f.metro || a.features.includes("Metró a közelben"))
  )
}
export function rentLabels(f: RentSearch) {
  return [
    f.place,
    f.kind,
    f.rentMin && money(f.rentMin) + "-tól",
    f.rentMax !== undefined && money(f.rentMax) + "-ig",
    f.totalMax !== undefined && "Összesen ≤ " + money(f.totalMax),
    f.pets && "Kisállat hozható",
    f.furnished,
    f.by && "Költözés " + f.by + "-ig",
    f.months && f.months + " hónapra",
    f.depositMax !== undefined && "Kaució ≤ " + f.depositMax + " hó",
    f.size && f.size + " m²-től",
    f.rooms && f.rooms + " szobától",
    f.balcony && "Erkély",
    f.garden && "Kert",
    f.lift && "Lift",
    f.metro && "Metró",
    f.garage && "Garázs",
    f.quiet && "Csendes",
    f.plan && "Alaprajz",
    f.trip && unpackTrip(f.trip)?.limit + " perc",
  ]
    .filter(Boolean)
    .join(" · ")
}

export function sharedFilters(basic: Filters) {
  const f: RentSearch = {}
  for (const k of [
    "place",
    "kind",
    "size",
    "rooms",
    "trip",
    "balcony",
    "garden",
    "lift",
    "quiet",
    "metro",
    "garage",
    "plan",
  ] as const)
    if (basic[k]) Object.assign(f, { [k]: basic[k] })
  return f
}

// Seller drafts use whole monthly forints for rentals and millions for sales.
export function catalogHome(
  a: Ad & { featured?: boolean; live?: boolean; version?: number }
): import("./homes").Home {
  const base = homes[a.seed ?? -1]
  const l = a.lease
  const available =
    l?.available && l.available > today() ? l.available : "Azonnal"
  const photos = a.photos.map((url, i) => {
    const match = url.match(/^\/homes\/(\d+)\.jpg$/)
    return match ? Number(match[1]) : -(i + 1)
  })
  return {
    ...base,
    ...rentPlace(a),
    id: a.id,
    kind: a.kind,
    lease: l,
    soon: a.soon,
    featured: a.featured,
    price: l ? Number(a.cost) / 1e6 : Number(a.cost),
    size: +a.size,
    rooms: +a.rooms,
    seller: a.seller,
    common: l?.common ?? base?.common ?? 0,
    utilities: l?.utilities ?? base?.utilities ?? 0,
    text: a.description,
    photos,
    uploaded: a.photos,
    layout: linkedPlan(a)?.layout,
    floorPlan: a.floorPlan,
    custom: !base,
    liveVersion: a.live ? a.version : undefined,
    features: a.features,
    lift: a.features.includes("Lift") || undefined,
    details: base
      ? {
          ...base.details,
          available,
          originalPrice: undefined,
          changedDays: undefined,
        }
      : {
          available,
          built: 0,
          levels: 0,
          bathrooms: 0,
          condition: "",
          material: "",
          orientation: "",
          view: "",
          heating: "",
          energy: "",
          insulation: "",
          cooling: false,
          accessible: false,
          parking: "",
          transit: "",
          stopWalk: 0,
          shopWalk: 0,
          listedDays: 0,
        },
  }
}
