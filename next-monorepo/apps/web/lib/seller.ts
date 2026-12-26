import { homes, photo, price, type Home } from "./homes"

export const sections = {
  overview: "Áttekintés",
  listings: "Hirdetéseim",
  leads: "Érdeklődők",
  promote: "Kiemelés",
  plans: "Csomagok",
  edit: "Szerkesztés",
  create: "Új hirdetés",
}
export type Section = keyof typeof sections
export type Go = (tab: Section, id?: string) => void
export const offers = [
  {
    name: "Gyors kiemelés",
    days: 7,
    fee: 2990,
    channels: ["Keresési találatok"],
    description: "Egy hétig előrébb jelenik meg a megfelelő találatok között.",
  },
  {
    name: "Kiemelt hirdetés",
    days: 30,
    fee: 7990,
    channels: ["Keresési találatok", "Személyes ajánló"],
    description:
      "A keresés mellett a hasonló otthonokat nézegető vevők ajánlójába is bekerülhet.",
  },
  {
    name: "Prémium hirdetés",
    days: 30,
    fee: 12990,
    channels: ["Keresési találatok", "Személyes ajánló", "Napi e-mail"],
    description:
      "A mentett keresések napi értesítőiben is helyet kaphat. Részletes elemzéssel.",
  },
]
export const plans = [
  {
    name: "Alap",
    fee: 0,
    limit: 0,
    info: "Ingyenes feladás, alapstatisztikák és Lea javaslatai.",
  },
  {
    name: "Pro",
    fee: 9990,
    limit: 0,
    info: "Részletes riportok, árpróba, keresleti előrejelzés és vevői igények.",
  },
  {
    name: "Starter",
    fee: 14990,
    limit: 15,
    info: "Pro funkciók, XML-szinkron, közös érdeklődőlista és 2 kiemelés.",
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
export type Campaign = {
  credit?: boolean
  offer: number
  end: number
  channels: string[]
}
export const credits = [0, 0, 2, 6, 15, 0]
export type Ad = {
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
  campaign?: Campaign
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
export const summary = (ad: Ad) =>
  [
    ad.kind,
    ad.size && ad.size + " m²",
    ad.rooms && ad.rooms + " szoba",
    ad.cost && price(+ad.cost),
  ]
    .filter(Boolean)
    .join(" · ")
export function sample(index: number): Ad {
  const h = homes[index]!
  return {
    ...blank,
    id: h.id,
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
export const demoAds = [sample(0), sample(1), sample(3)]
export const activeCampaign = (ad: Ad, now: number) =>
  ad.campaign && ad.campaign.end > now ? ad.campaign : undefined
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
  const audience = Math.min(460, Math.max(38, Math.round((184 * 84.9) / base)))
  const buyers = (cost: number) =>
    Math.min(
      audience,
      Math.max(0, Math.round(audience * (0.685 + (1 - cost / base) * 2.65)))
    )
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
    percent: [76, 63, 52, 29][i]! - (ad.seed ?? 0) * 2,
    has: ad.features.includes(name),
  }))
  return {
    audience,
    current,
    buyers,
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
      " eladó.",
    amenities.length
      ? "Ami kiemeli az ingatlant – " +
        amenities.join(", ").toLocaleLowerCase("hu") +
        "."
      : "",
    "Az irányár " + price(+ad.cost) + ". Megtekintéshez keress üzenetben!",
  ]
    .filter(Boolean)
    .join(" ")
}
