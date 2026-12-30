import { listingId } from "./publication"
import { municipalities } from "./municipalities"
import {
  areaOf,
  environment,
  journey,
  unpackTrip,
  tripLabel,
} from "./neighborhood"
import { amount, priceDrop, buda, homes, lake, price, type Home } from "./homes"

export const districts = [
  "i",
  "ii",
  "iii",
  "iv",
  "v",
  "vi",
  "vii",
  "viii",
  "ix",
  "x",
  "xi",
  "xii",
  "xiii",
  "xiv",
  "xv",
  "xvi",
  "xvii",
  "xviii",
  "xix",
  "xx",
  "xxi",
  "xxii",
  "xxiii",
]
export const districtNames = districts.map((d) => d.toUpperCase() + ". kerület")
export const places = [
  "Budapest",
  "Buda",
  "Pest",
  "Balaton",
  "Érd",
  "Balatonfüred",
  "Siófok",
  ...districtNames,
  ...homes.map((h) => h.area),
]
export const kinds = ["Lakás", "Ház", "Nyaraló"] as const
export const extras = {
  balcony: "Erkély",
  garden: "Kert",
  lift: "Lift",
  metro: "Metró 10 percen belül",
  garage: "Garázs",
  above: "Emeleti",
  groundBedroom: "Földszinti hálószoba",
  reduced: "Csökkentett ár",
  plan: "Alaprajzzal",
  soon: "Hamarosan",
  quiet: "Csendes környék · ≤55 dB",
}
export type Filters = {
  place?: string
  trip?: string
  follow?: string
  kind?: Home["kind"]
  max?: number
  strict?: boolean
  min?: number
  size?: number
  maxSize?: number
  plot?: number
  gardenSize?: number
  gallery?: "yes" | "no"
  rooms?: number
  seller?: Home["seller"]
} & Partial<Record<keyof typeof extras, boolean>>

const countyByCity = new Map(
  Object.entries(municipalities).flatMap(([county, towns]) =>
    towns.map((town) => [town, county] as const)
  )
)
const townNames = new Map(
  Array.from(countyByCity.keys(), (town) => [normalize(town), town])
)
export function countyForTown(name?: string) {
  return name ? countyByCity.get(name) : undefined
}
// Keep neighbourhoods with the same name on opposite sides of a district boundary distinct.
export function neighborhoodPlace(district: string, area: string) {
  return district + " · " + area
}
export function splitNeighborhood(place = "") {
  const [district, area] = place.split(" · ")
  return district &&
    area &&
    (districtNames.includes(district) || countyForTown(area) === district)
    ? { district, area }
    : undefined
}
export function matchesPlace(
  h: Pick<Home, "district" | "city" | "area">,
  p?: string
) {
  const neighborhood = splitNeighborhood(p)
  if (neighborhood?.district.endsWith(" vármegye"))
    return h.city === neighborhood.area
  if (neighborhood)
    return (
      h.city === "Budapest" &&
      h.district + " kerület" === neighborhood.district &&
      normalize(h.area) === normalize(neighborhood.area)
    )
  const regions = p?.split(" + ") ?? []
  return (
    !p ||
    regions.includes(h.city) ||
    (countyForTown(h.city) && regions.includes(countyForTown(h.city)!)) ||
    p === h.area ||
    (h.district && selectedDistricts(p).includes(h.district + " kerület")) ||
    (p === "Buda" && buda(h)) ||
    (p === "Pest" && h.city === "Budapest" && !buda(h)) ||
    (p === "Balaton" && lake(h))
  )
}
export function matches(h: Home, f: Filters) {
  if (f.follow && f.follow !== h.id) return false
  const travel = unpackTrip(f.trip)
  if (
    travel &&
    (journey(areaOf(h), travel.hub, travel.mode) ?? Infinity) > travel.limit
  )
    return false
  if (f.quiet && environment(areaOf(h)).noise > 55) return false
  if (f.plan && !h.layout && !h.floorPlan) return false
  if (f.soon && !h.soon) return false
  const location = matchesPlace(h, f.place)
  return Boolean(
    location &&
    (!f.kind || h.kind === f.kind) &&
    (!f.seller || h.seller === f.seller) &&
    (f.max === undefined || (f.strict ? h.price < f.max : h.price <= f.max)) &&
    h.price >= (f.min ?? 0) &&
    h.size >= (f.size ?? 0) &&
    h.size <= (f.maxSize ?? Infinity) &&
    h.rooms >= (f.rooms ?? 0) &&
    (h.plot ?? 0) >= (f.plot ?? 0) &&
    (!f.balcony || h.balcony || h.features?.includes("Erkély")) &&
    (!f.garden || h.gardenSize || h.features?.includes("Kert")) &&
    (h.gardenSize ?? 0) >= (f.gardenSize ?? 0) &&
    (!f.gallery || !!h.gallery === (f.gallery === "yes")) &&
    (!f.metro || (h.metro && h.metro <= 10)) &&
    (!f.garage || h.garage || h.features?.includes("Garázs")) &&
    (!f.lift || h.lift) &&
    (!f.groundBedroom || h.groundBedroom) &&
    (!f.reduced || priceDrop(h) > 0) &&
    (!f.above || (h.floor ?? 0) > 0)
  )
}
export function normalize(q: string) {
  return (
    q
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/(\d),(\d)/g, "$1.$2")
      .replace(/\b(?:rent|rentals?|to let)\b/g, "kiado")
      .replace(/\b(?:flats?|apartments?|studios?)\b/g, "lakas")
      .replace(/\bhouses?\b/g, "haz")
      .replace(/\bpet[- ]friendly\b/g, "kisallat")
      .replace(/\bfurnished\b/g, "butorozott")
      .replace(/\bmillion\b/g, "millio")
      .replace(/\b(?:bed)?rooms?\b/g, "szoba")
      .replace(/\b(?:at least|minimum of)\b/g, "legalabb")
      .replace(/\b(?:up to|at most|no more than)\b/g, "legfeljebb")
      .replace(/\b(?:sq\.? ?m|sqm|square metres?|square meters?)\b/g, "m²")
      .replace(/\b(?:elevator|elevators)\b/g, "lift")
      .replace(/\bgarage\b/g, "garazs")
      .replace(/\bquiet\b/g, "csendes")
      .replace(/\bfloor ?plan\b/g, "alaprajz")
      .replace(/\b(?:subway|underground)\b/g, "metro")
      .replace(/\b(and|or) district\b/g, "vagy district")
      .replace(
        /\bdistricts? (\d{1,2}|[ivx]+) (?:and|or) (\d{1,2}|[ivx]+)\b/g,
        "$1 vagy $2 kerulet"
      )
      .replace(/\bdistrict ([ivx]+|[0-9]{1,2})\b/g, "$1 kerulet")
      .replace(/\bbalcony\b/g, "erkely")
      // "garázzsal" and "70 és 90 millió között" in the forms the rules expect.
      .replace(/\bgarazzs/g, "garazs")
      .replace(/\bbillion\b/g, "milliard")
      .replace(
        /\b(\d+(?:\.\d+)?)\s*(?:millio\w*|m)?\s*(?:es|and)\s+(\d+(?:\.\d+)?)(\s*(?:millio|ezer|e|k|m)\b)(?=\s*(?:ft|forint)?\s*kozott)/g,
        "$1-$2$3"
      )
      .replace(
        /\bbetween (\d+(?:\.\d+)?)\s*(?:millio|m|k)?\s+and\s+(\d+(?:\.\d+)?)/g,
        "$1-$2"
      )
      .replace(/\bgarden\b/g, "kert")
  )
}
// Store one readable location in existing shared URLs, alerts and preferences.
export function selectedDistricts(place = "") {
  if (!place.endsWith(" kerület")) return []
  const numbers = place.slice(0, -" kerület".length).split(", ")
  return districtNames.filter((name) => numbers.includes(name.split(" ")[0]!))
}
export function districtPlace(names: string[]) {
  const numbers = districtNames
    .filter((n) => names.includes(n))
    .map((n) => n.split(" ")[0])
  return numbers.length ? numbers.join(", ") + " kerület" : "Budapest"
}
export function toggleDistrict(place: string | undefined, name: string) {
  const selected = selectedDistricts(place)
  return districtPlace(
    selected.includes(name)
      ? selected.filter((n) => n !== name)
      : [...selected, name]
  )
}

export function parse(q: string): Filters {
  const s = normalize(q)
  const f: Filters = {}
  const districtGroups = s.matchAll(
    /\b((?:(?:[xiv]+|\d{1,2})\.?\s*(?:,|es\b|vagy\b)\s*)*(?:[xiv]+|\d{1,2})\.?)\s*ker/g
  )
  const requested = Array.from(districtGroups)
    .flatMap((m) => m[1]!.match(/\b[xiv]+\b|\d+/g) ?? [])
    .concat(
      // "a XIII.-ban" names a district without the word itself.
      Array.from(
        s.matchAll(/\b([xiv]{1,5}|\d{1,2})\.\s*-?\s*(?:ban|ben|ba|be)\b/g),
        (m) => m[1]!
      )
    )
    .map((d) => (districts[Number(d) - 1] ?? d).toUpperCase() + ". kerület")
    .filter((d) => districtNames.includes(d))
  const place = [
    ...places,
    "Szeged",
    "Debrecen",
    "Győr",
    "Pécs",
    "Kecskemét",
    "Miskolc",
    "Veszprém",
    "Sopron",
    "Nyíregyháza",
    "Székesfehérvár",
    "Szombathely",
    "Szentendre",
    "Budaörs",
    "Dunakeszi",
    "Gödöllő",
    "Diósd",
    "Eger",
    "Gárdony",
    "Tatabánya",
    "Szekszárd",
    "Salgótarján",
    "Szolnok",
    "Kaposvár",
    "Békéscsaba",
    "Zalaegerszeg",
  ]
    .sort((a, b) => b.length - a.length)
    .find(
      (p) =>
        !p.includes("kerület") &&
        new RegExp(
          "\\b" +
            normalize(p) +
            "(?:on|en|an|n|ban|ben|i|rol|bol|et|t|nal|nel|ott|ett)?\\b"
        ).test(s)
    )
  if (requested.length) f.place = districtPlace(requested)
  else if (/ujbuda/.test(s)) f.place = "XI. kerület"
  else if (/belvaros/.test(s)) f.place = "Belváros"
  else if (/\bcsepel/.test(s)) f.place = "XXI. kerület"
  else if (/\bpestszentlorinc/.test(s)) f.place = "XVIII. kerület"
  else if (place) f.place = place
  else if (/\bbp\b/.test(s)) f.place = "Budapest"
  else {
    // Match whole town names and common Hungarian suffixes without 3,154 regular expressions.
    for (const word of s.match(/[a-z-]{4,}/g) ?? []) {
      const town =
        townNames.get(word) ??
        townNames.get(word.replace(/(?:ban|ben|on|en|an|nal|nel|i|n)$/, ""))
      if (town) {
        f.place = town
        break
      }
    }
  }
  if (/nyaralo/.test(s)) f.kind = "Nyaraló"
  else if (/\bhaz|csaladi haz|ikerhaz|sorhaz|\bvilla(?!m)/.test(s))
    f.kind = "Ház"
  else if (/lakas|garzon/.test(s)) f.kind = "Lakás"
  const cost = s.match(
    /(?:(\d+(?:\.\d+)?)\s*[-–]\s*)?(\d+(?:\.\d+)?)\s*m(?:illio\w*|ft|ig|\b)(?![²2])/
  )
  if (cost) {
    const start = cost.index ?? 0
    const lowerBound =
      /tol$/.test(cost[0]) ||
      /^[- ]?(?:ft[- ]?)?tol/.test(
        s.slice(start + cost[0].length).trimStart()
      ) ||
      /(?:legalabb|minimum|min\.?)\s*$/.test(s.slice(0, start))
    if (lowerBound && !cost[1]) f.min = Number(cost[2])
    else {
      f.max = Number(cost[2])
      if (cost[1]) f.min = Number(cost[1])
      if (/alatt|kevesebb|\bunder\b|less than/.test(s)) f.strict = true
    }
  } else {
    const huf = s.match(/(\d{1,3}(?:[ .]?\d{3}){2,3})\s*(?:ft|forint|-?ig\b)/)
    const billion = s.match(/(\d+(?:\.\d+)?)\s*milliard/)
    // Homes cost tens or hundreds of millions, so "90-ig" can only be a price.
    const bare = s.match(/(?<![\d.]|\d )([1-9]\d{1,2})\s*-?ig\b/)
    if (huf?.[1]) f.max = Number(huf[1].replace(/[ .]/g, "")) / 1e6
    else if (billion) f.max = Number(billion[1]) * 1000
    else if (bare) f.max = Number(bare[1])
    if (billion && /alatt|kevesebb|\bunder\b|less than/.test(s)) f.strict = true
  }
  const areas = s.matchAll(
    /(?:(\d+)\s*[-–]\s*)?(\d+)\s*(?:nm|m²|m2|negyzetmeter)(?:-?es)?(\s+telek\w*|\s+kert\w*)?/g
  )
  for (const area of areas) {
    if (area[3]?.trim().startsWith("kert")) f.gardenSize = Number(area[2])
    else if (area[3]) f.plot = Number(area[2])
    else if (area[1]) {
      f.size = Number(area[1])
      f.maxSize = Number(area[2])
    } else if (
      /(?:legfeljebb|maximum|max\.?)\s*$/.test(s.slice(0, area.index)) ||
      /^-?ig\b/.test(s.slice((area.index ?? 0) + area[0].length))
    )
      f.maxSize = Number(area[2])
    else f.size = Number(area[2])
  }
  const rooms = s.match(/(\d+|ket|ketto|harom|negy|ot)[ -]*szoba/)?.[1]
  if (rooms)
    f.rooms =
      (
        { ket: 2, ketto: 2, harom: 3, negy: 4, ot: 5 } as Record<string, number>
      )[rooms] ?? Number(rooms)
  const half = s.match(/(?:(\d|egy|ket|ketto|harom|negy) es |(mas))fel ?szoba/)
  if (half)
    f.rooms = half[2]
      ? 1.5
      : ((
          { egy: 1, ket: 2, ketto: 2, harom: 3, negy: 4 } as Record<
            string,
            number
          >
        )[half[1]!] ?? Number(half[1])) + 0.5
  if (
    /arcsokk|csokkentett ar|areses|arengedmeny|aruk csokkent|csokkent az ar/.test(
      s
    )
  )
    f.reduced = true
  if (/alaprajz/.test(s) && !/alaprajz nelkul/.test(s)) f.plan = true
  if (/hamarosan|elohirdet/.test(s)) f.soon = true
  if (/csendes|alacsony zaj/.test(s)) f.quiet = true
  const time = s.match(/(\d{1,3})\s*perc/)
  if (
    time &&
    /deak|vaci ut|goncz arpad|kelenfold.*(allomas|palyaudvar)/.test(s)
  ) {
    const hub = /vaci ut|goncz arpad/.test(s) ? 2 : /kelenfold/.test(s) ? 1 : 0
    const trip = [
      hub,
      /autoval|kocsival/.test(s) ? 1 : /biciklivel|kerekparral/.test(s) ? 2 : 0,
      time[1],
    ].join("-")
    if (unpackTrip(trip)) f.trip = trip
    if (hub === 1 && f.place === "Kelenföld") delete f.place
  }
  if (/erkely/.test(s)) f.balcony = true
  if (/kert/.test(s) && !f.gardenSize) f.garden = true
  if (/galeria/.test(s)) {
    if (!/mindegy|nem fontos/.test(s))
      f.gallery =
        /nem galeria|galeria nelkul|ne legyen galeria|galeriamentes/.test(s)
          ? "no"
          : "yes"
  }
  if (
    /lift/.test(s) &&
    !/lift (?:nelkul|nem fontos)|nem (?:kell|fontos a) lift/.test(s)
  )
    f.lift = true
  if (/metro/.test(s)) f.metro = true
  if (/foldszinti halo|halo\w* a foldszinten/.test(s)) f.groundBedroom = true
  if (/garazs/.test(s)) f.garage = true
  if (/ne legyen foldszinti|emeleti/.test(s)) f.above = true
  if (/maganszemely|tulajdonos/.test(s)) f.seller = "Magánszemély"
  if (/kozvetito/.test(s))
    f.seller =
      /kozvetito(?:k)? (?:nelkul|kimeljenek)|nem (?:kerek |szeretnek )?kozvetito/.test(
        s
      )
        ? "Magánszemély"
        : "Ingatlanközvetítő"
  return f
}
export function rentalQuery(text: string) {
  return /\b(kiado|alberlet|berel|berbe ?ado|berles|lakber|berleti dij)/.test(
    normalize(text)
  )
}
export function searchNotice(text: string) {
  const s = normalize(text)
  if (
    /medence|lift nelkul|iskola|ovoda|kisallat|allatbarat|panel|tegla|ujepites|felujit|\bpool\b|school|new.?build|renovated/.test(
      s
    )
  )
    return "Nem minden szempontot tudtam szűrni. Csak a fenti feltételek érvényesek."
  return ""
}

export function labels(f: Filters) {
  const list: [keyof Filters, string][] = []
  if (f.place) list.push(["place", f.place])
  if (f.follow)
    list.push([
      "follow",
      "Indulás · " +
        (homes.find((h) => h.id === f.follow)?.area ?? "követett ingatlan"),
    ])
  if (f.trip) list.push(["trip", tripLabel(f.trip)])
  if (f.kind) list.push(["kind", f.kind])
  if (f.min !== undefined) list.push(["min", price(f.min) + "-tól"])
  if (f.max !== undefined)
    list.push(["max", price(f.max) + (f.strict ? " alatt" : "-ig")])
  if (f.rooms) list.push(["rooms", amount(f.rooms) + "+ szoba"])
  if (f.size) list.push(["size", f.size + " m²-től"])
  if (f.maxSize) list.push(["maxSize", f.maxSize + " m²-ig"])
  if (f.gallery)
    list.push(["gallery", f.gallery === "yes" ? "Galériás" : "Galéria nélkül"])
  if (f.gardenSize)
    list.push(["gardenSize", "Kert " + f.gardenSize + " m²-től"])
  if (f.plot) list.push(["plot", f.plot + " m² telektől"])
  if (f.seller) list.push(["seller", f.seller])
  for (const key of Object.keys(extras) as (keyof typeof extras)[])
    if (f[key]) list.push([key, extras[key]])
  return list
}

export function fromParams(params: Pick<URLSearchParams, "get">) {
  const f: Filters = {}
  for (const k of ["place", "kind", "seller"] as const) {
    const v = params.get(k)
    if (v) Object.assign(f, { [k]: v })
  }
  const followed = params.get("follow")
  if (followed && (homes.some((h) => h.id === followed) || listingId(followed)))
    f.follow = followed
  const trip = params.get("trip")
  if (trip && unpackTrip(trip)) f.trip = trip
  const gallery = params.get("gallery")
  if (gallery === "yes" || gallery === "no") f.gallery = gallery
  for (const k of [
    "size",
    "maxSize",
    "rooms",
    "plot",
    "gardenSize",
    "min",
    "max",
  ] as const) {
    const v = params.get(k)
    if (v && Number.isFinite(Number(v))) f[k] = Number(v)
  }
  for (const k of [...Object.keys(extras), "strict"])
    if (params.get(k) === "true") Object.assign(f, { [k]: true })
  return f
}
export function searchUrl(filters: Filters, q = "") {
  const params = new URLSearchParams({ view: "kereses" })
  if (q) params.set("q", q)
  for (const [k, v] of Object.entries(filters))
    if (v !== false && v !== undefined) params.set(k, String(v))
  return "?" + params
}

// Keep shared requirements when switching property types.
export function withKind(f: Filters, kind: Filters["kind"]): Filters {
  const next = { ...f, kind }
  if (kind === "Lakás") {
    delete next.groundBedroom
    delete next.gardenSize
    delete next.plot
    delete next.garden
  } else if (kind) {
    delete next.gallery
    delete next.lift
    delete next.above
    delete next.balcony
  }
  return next
}

// Count a price cut as a new budget match only if the other criteria already fit.
export function enteredBudget(h: Home, filters: Filters) {
  const before = h.details.originalPrice
  if (filters.max === undefined || !before || !matches(h, filters)) return false
  return filters.strict ? before >= filters.max : before > filters.max
}
