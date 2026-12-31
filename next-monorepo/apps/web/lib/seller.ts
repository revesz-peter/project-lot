import { homes, photo, price, money, type Home } from "./homes"

export const sections = {
  overview: "Áttekintés",
  listings: "Hirdetéseim",
  leads: "Érdeklődők",
  plans: "Csomagok",
  edit: "Szerkesztés",
  create: "Új hirdetés",
}
export type Section = keyof typeof sections
export type Go = (tab: Section, id?: string) => void
export const plans = [
  {
    name: "Alap",
    fee: 0,
    limit: 0,
    info: "Ingyenes feladás, alapstatisztikák és Lea javaslatai.",
  },
  // One-time fee for one home for sale, 30 days, no automatic renewal. Not purchasable until checkout exists.
  {
    name: "Vevőradar",
    fee: 36900,
    limit: 0,
    info: "Előrébb a találatok között, hozzád illő vevők és diszkrét eladás.",
  },
  {
    name: "Starter",
    fee: 14990,
    limit: 15,
    info: "Részletes statisztikák, XML-szinkron, közös érdeklődőlista és 2 kiemelés.",
  },
  {
    name: "Professional",
    fee: 39990,
    limit: 60,
    info: "Csapatkezelés, API-kapcsolat és 6 kiemelés.",
  },
  {
    name: "Business",
    fee: 89990,
    limit: 200,
    info: "Irodai jelentések és 15 kiemelés.",
  },
  {
    name: "Enterprise",
    fee: 0,
    limit: -1,
    info: "Egyedi integráció, több iroda és személyre szabott keret.",
  },
]
export const furnishings = [
  "Bútorozott",
  "Részben bútorozott",
  "Bútorozatlan",
] as const
export type Lease = {
  furnished: (typeof furnishings)[number]
  pets: boolean
  deposit: number
  months: number
  available: string
  common: number
  utilities: number
  district?: string
}
export type Ad = {
  district?: string
  lease?: Lease // cost is whole Ft/month for rentals, millions of Ft for sales
  id: string
  kind: Home["kind"]
  city: string
  area: string
  size: string
  rooms: string
  cost: string
  features: string[]
  description: string
  photos: string[]
  floorPlan?: string
  seller: Home["seller"]
  seed?: number
  baseline?: number
  paused?: boolean
  soon?: boolean
  // Existing demos may still have an unexpired promotion.
  campaign?: { end: number }
}
export const blank: Ad = {
  id: "",
  kind: "Lakás",
  city: "",
  area: "",
  size: "",
  rooms: "",
  cost: "",
  features: [],
  description: "",
  photos: [],
  seller: "Magánszemély",
}
export const features = [
  "Erkély",
  "Lift",
  "Kert",
  "Garázs",
  "Klíma",
  "Felújított",
  "Galéria",
  "Metró a közelben",
]
export const title = (ad: Ad) =>
  [ad.city, ad.area].filter(Boolean).join(", ") || "Új ingatlan"
export const asking = (ad: Ad) =>
  ad.lease ? money(+ad.cost) + "/hó" : price(+ad.cost)
export const summary = (ad: Ad, tr: (hu: string, en?: string) => string) =>
  [
    tr(ad.kind),
    ad.size && ad.size + " m²",
    ad.rooms && ad.rooms + tr(" szoba", +ad.rooms === 1 ? " room" : " rooms"),
    ad.cost && tr(asking(ad)),
  ]
    .filter(Boolean)
    .join(" · ")
export function sample(index: number): Ad {
  const h = homes[index]!
  return {
    ...blank,
    id: h.id,
    soon: h.soon,
    kind: h.kind,
    city: h.city,
    area: h.area,
    size: String(h.size),
    rooms: String(h.rooms),
    cost: String(h.price),
    seller: h.seller,
    description: h.text,
    photos: h.photos.map(photo),
    seed: index,
    features: features.filter(
      (_, i) =>
        [
          h.balcony,
          h.lift,
          h.plot,
          h.garage,
          h.details.cooling,
          h.details.condition === "Felújított",
          h.gallery,
          h.metro,
        ][i]
    ),
  }
}
export const demoAds = [sample(0), sample(1), sample(3), sample(2)]
// Highlighting is derived from the agency plan, never persisted on a listing.
// Keep agency allowances and honour previously activated demo promotions.
export function featuredIds(ads: Ad[], plan = 0, now = Date.now()) {
  const active = ads.filter((a) => !a.paused && !a.soon)
  const limit = [0, 0, 2, 6, 15, 0][plan] ?? 0
  return new Set(
    active
      .filter((a, i) => i < limit || (a.campaign?.end ?? 0) > now)
      .map((a) => a.id)
  )
}
export const metrics = ["Megtekintés", "Mentés", "Összevetés", "Megkeresés"]
export const contacts = [
  "Kovács Anna",
  "Varga Dániel",
  "Tóth Réka",
  "Nagy Máté",
  "Horváth Eszter",
  "Szabó Bence",
  "Kiss Dóra",
  "Balogh Zoltán",
]
export const stages = [
  "Új",
  "Kapcsolatban",
  "Megtekintés",
  "Ajánlat",
  "Lezárva",
]
// Split the demo totals into daily counts without rounding away sparse events.
export function activity(ad: Ad, metric: number) {
  const n = ad.seed
  const total =
    n === undefined
      ? 0
      : Math.round([1284, 47, 32, 8][metric]! / (1 + n * 0.32))
  return [0.61, 0.82, 1].flatMap((ratio, month) => {
    const weights = Array.from({ length: 30 }, (_, i) => {
      const x = i + month * 30 + (n ?? 0) * 4 + metric * 3
      return (
        25 +
        i * 1.6 +
        Math.sin(x * 0.72) * 12 +
        Math.cos(x * 1.65) * 10 +
        Math.sin(x * 5.96) * 6
      )
    })
    const sum = weights.reduce((x, y) => x + y)
    let cumulative = 0
    return weights.map((w) => {
      const before = Math.round(cumulative)
      cumulative += (w * total * ratio) / sum
      return Math.round(cumulative) - before
    })
  })
}
export const total = (arr: number[]) => arr.reduce((x, y) => x + y, 0)
export function demand(ad: Ad) {
  const base =
    ad.seed === undefined ? (ad.baseline ?? +ad.cost) : homes[ad.seed]!.price
  // Stable fictional search profiles, scoped to the listing's area and type.
  // Changing the trial price must not regenerate the audience.
  const area = [ad.city, ad.area, ad.kind].join("|").toLocaleLowerCase("hu-HU")
  const seed = Array.from(area).reduce(
    (v, c) => (v * 31 + c.charCodeAt(0)) % 7919,
    0
  )
  const count = Math.min(
    600,
    Math.max(76, Math.round((290 * homes[0]!.price) / base))
  )
  const typical = ad.kind === "Lakás" ? 58 : ad.kind === "Ház" ? 112 : 72
  const preferencesPool =
    ad.kind === "Lakás"
      ? ["Lift", "Erkély", "Metró a közelben", "Klíma"]
      : ["Kert", "Garázs", "Klíma"]
  const matching = Array.from({ length: count }, (_, i) => {
    const n = i + seed
    const feature =
      n % 4 === 0
        ? preferencesPool[Math.floor(n / 4) % preferencesPool.length]
        : undefined
    return {
      feature,
      minSize:
        i % 9 === 0 ? 0 : Math.round(typical * (0.38 + ((n * 31) % 100) / 125)),
      rooms: i % 9 === 0 ? 1 : 1 + ((n * 13) % 4),
      limit: Math.round(10 * base * (0.88 + ((n * 149) % 397) / 1000)) / 10,
      optIn: (n * 73) % 100 < 58,
    }
  }).filter(
    (s) =>
      +ad.size >= s.minSize &&
      +ad.rooms >= s.rooms &&
      (!s.feature || ad.features.includes(s.feature))
  )
  const audience = matching.length
  const buyers = (cost: number) =>
    matching.filter((s) => s.limit >= cost).length
  const subscribers = (cost: number) =>
    matching.filter((s) => s.optIn && s.limit >= cost).length
  const competition = (cost: number) =>
    Math.max(1, Math.round((count / 17) * (base / cost) ** 1.4))
  const current = buyers(+ad.cost)
  const target = Math.max(0.1, Math.floor(+ad.cost * 9.5) / 10)
  const comparable = Math.round(
    ((base * 1e6) / (ad.seed === undefined ? +ad.size : homes[ad.seed]!.size)) *
      0.961
  )
  const meter = Math.round((+ad.cost * 1e6) / +ad.size)
  const diff = Math.round((meter / comparable - 1) * 100)
  const trends =
    ad.kind === "Lakás"
      ? ["Erkély", "Lift", "Klíma", "Galéria"]
      : ["Kert", "Garázs", "Klíma", "Felújított"]
  const preferences = trends.map((name, i) => ({
    name,
    percent: [76, 63, 52, 29][i]! - ((ad.seed ?? 0) % 10) * 2,
    has: ad.features.includes(name),
  }))
  return {
    audience,
    current,
    buyers,
    subscribers,
    competition,
    target,
    meter,
    comparable,
    diff,
    preferences,
  }
}
export function description(ad: Ad) {
  const amenities = ad.features.filter((f) => f !== "Felújított")
  const kind = ad.kind.toLocaleLowerCase("hu")
  const condition = ad.features.includes("Felújított") ? "felújított " : ""
  return [
    title(ad) +
      " · " +
      ad.size +
      " m²-es, " +
      ad.rooms +
      " szobás " +
      condition +
      kind +
      (ad.lease ? " kiadó." : " eladó."),
    amenities.length
      ? "Ami kiemeli az ingatlant – " +
        amenities.join(", ").toLocaleLowerCase("hu") +
        "."
      : "",
    (ad.lease ? "A bérleti díj " : "Az irányár ") +
      asking(ad) +
      ". Megtekintéshez keress üzenetben!",
  ]
    .filter(Boolean)
    .join(" ")
}
