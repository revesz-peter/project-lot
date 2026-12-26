import { amount, buda, homes, lake, price, type Home } from "./homes"

export const places = [
  "Budapest",
  "Buda",
  "Pest",
  "Balaton",
  "Érd",
  "Balatonfüred",
  "Siófok",
  ...["II.", "V.", "XI.", "XIII.", "XXII."].map((d) => d + " kerület"),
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
}
export type Filters = {
  place?: string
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

const countyByCity: Record<string, string> = {
  Érd: "Pest vármegye",
  Siófok: "Somogy vármegye",
  Balatonfüred: "Veszprém vármegye",
}
export function matches(h: Home, f: Filters) {
  const p = f.place
  const location =
    !p ||
    p === h.city ||
    p === countyByCity[h.city] ||
    p === h.area ||
    (h.district && selectedDistricts(p).includes(h.district + " kerület")) ||
    (p === "Buda" && buda(h)) ||
    (p === "Pest" && h.city === "Budapest" && !buda(h)) ||
    (p === "Balaton" && lake(h))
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
    (!f.balcony || h.balcony) &&
    (!f.garden || h.gardenSize) &&
    (h.gardenSize ?? 0) >= (f.gardenSize ?? 0) &&
    (!f.gallery || h.gallery === (f.gallery === "yes")) &&
    (!f.metro || (h.metro && h.metro <= 10)) &&
    (!f.garage || h.garage) &&
    (!f.lift || h.lift) &&
    (!f.groundBedroom || h.groundBedroom) &&
    (!f.above || (h.floor ?? 0) > 0)
  )
}
export function normalize(q: string) {
  return q
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d),(\d)/g, "$1.$2")
}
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
    .flatMap((m) => m[1]!.match(/[xiv]+|\d+/g) ?? [])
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
  else if (place) f.place = place
  else if (/\bbp\b/.test(s)) f.place = "Budapest"
  if (/nyaralo/.test(s)) f.kind = "Nyaraló"
  else if (/\bhaz|csaladi haz|ikerhaz|sorhaz/.test(s)) f.kind = "Ház"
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
      if (/alatt|kevesebb/.test(s)) f.strict = true
    }
  } else {
    const huf = s.match(/(\d{1,3}(?:[ .]?\d{3}){2,3})\s*(?:ft|forint)/)
    if (huf?.[1]) f.max = Number(huf[1].replace(/[ .]/g, "")) / 1e6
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
export function searchNotice(text: string) {
  const s = normalize(text)
  if (/\b(kiado|alberlet|berel|kiadasra keres)/.test(s))
    return "A demóban csak eladó ingatlanok vannak. A találatok vételárakat mutatnak."
  if (/medence|lift nelkul|iskola|ovoda|kisallat|allatbarat/.test(s))
    return "Nem minden szempontot tudtam szűrni. Csak a fenti feltételek érvényesek."
  return ""
}

export function labels(f: Filters) {
  const list: [keyof Filters, string][] = []
  if (f.place) list.push(["place", f.place])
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
