import { budapestFlats } from "./budapest-homes"
import type { Lease } from "./seller"
export type Home = {
  lease?: Lease
  floorPlan?: string
  uploaded?: string[]
  features?: string[]
  custom?: boolean
  liveVersion?: number
  id: string
  layout?: "large" | "compact"
  soon?: boolean
  featured?: boolean
  district?: string
  city: string
  area: string
  kind: "Ház" | "Lakás" | "Nyaraló"
  price: number // millions of forints, per month when lease is set
  size: number
  rooms: number
  balcony?: number
  plot?: number
  gardenSize?: number
  groundBedroom?: boolean
  gallery?: boolean
  floor?: number
  lift?: boolean
  metro?: number
  garage?: number
  utilities: number
  common: number
  seller: "Magánszemély" | "Ingatlanközvetítő"
  photos: number[]
  text: string
  details: {
    built: number
    condition: string
    material: string
    levels: number
    bathrooms: number
    orientation: string
    view: string
    heating: string
    energy: string
    insulation: string
    cooling: boolean
    accessible: boolean
    parking: string
    transit: string
    stopWalk: number
    shopWalk: number
    available: string
    listedDays: number
    originalPrice?: number
    changedDays?: number
  }
}

export const homes: Home[] = [
  {
    id: "lagymanyos",
    layout: "large",
    gallery: false,
    district: "XI.",
    city: "Budapest",
    area: "Lágymányos",
    kind: "Lakás",
    price: 104.9,
    size: 62,
    rooms: 3,
    balcony: 7,
    floor: 3,
    lift: true,
    metro: 6,
    utilities: 18600,
    common: 18600,
    seller: "Magánszemély",
    photos: [1, 2],
    details: {
      built: 1968,
      condition: "Felújított",
      material: "Tégla",
      levels: 5,
      bathrooms: 1,
      orientation: "Délnyugat",
      view: "Belső kert",
      heating: "Távfűtés, egyedi mérő",
      energy: "C",
      insulation: "12 cm",
      cooling: true,
      accessible: true,
      parking: "Fizetős utcai",
      transit: "Villamos",
      stopWalk: 3,
      shopWalk: 4,
      available: "30 napon belül",
      listedDays: 26,
      originalPrice: 108.5,
      changedDays: 8,
    },
    text: "A nappali délnyugati ablakain délután süt be a nap. Innen nyílik a csendes, belső kertre néző erkély. A két külön bejáratú szoba egyike dolgozónak is kényelmes. A házban lift működik.",
  },
  {
    id: "budaliget",
    district: "II.",
    city: "Budapest",
    area: "Budaliget",
    kind: "Ház",
    price: 224,
    size: 154,
    rooms: 5,
    plot: 760,
    gardenSize: 510,
    groundBedroom: true,
    garage: 2,
    utilities: 47000,
    common: 0,
    seller: "Ingatlanközvetítő",
    photos: [3, 4, 5, 6, 7],
    details: {
      built: 2017,
      condition: "Újszerű",
      material: "Tégla",
      levels: 2,
      bathrooms: 2,
      orientation: "Dél",
      view: "Erdő",
      heating: "Kondenzációs kazán",
      energy: "B",
      insulation: "15 cm",
      cooling: true,
      accessible: false,
      parking: "Dupla garázs",
      transit: "Busz",
      stopWalk: 7,
      shopWalk: 11,
      available: "60 napon belül",
      listedDays: 42,
      originalPrice: 235,
      changedDays: 14,
    },
    text: "A földszinten a konyha és az étkező egy térben kapott helyet a nappalival. A kert felé üvegajtók nyílnak, a terasz fölé nagy fák hajolnak. A földszinten vendégháló, az emeleten három háló található.",
  },
  {
    id: "ujlipotvaros",
    soon: true,
    gallery: false,
    district: "XIII.",
    city: "Budapest",
    area: "Újlipótváros",
    kind: "Lakás",
    price: 86.5,
    size: 53,
    rooms: 2,
    balcony: 5,
    floor: 4,
    lift: true,
    metro: 9,
    utilities: 15400,
    common: 17300,
    seller: "Magánszemély",
    photos: [8, 9],
    details: {
      built: 1936,
      condition: "Jó állapotú",
      material: "Tégla",
      levels: 6,
      bathrooms: 1,
      orientation: "Kelet",
      view: "Utca és udvar",
      heating: "Házközponti, mért",
      energy: "D",
      insulation: "Nincs adat",
      cooling: true,
      accessible: false,
      parking: "Fizetős utcai",
      transit: "Trolibusz",
      stopWalk: 4,
      shopWalk: 3,
      available: "Azonnal",
      listedDays: 12,
    },
    text: "A világos nappaliból egy kis erkélyre lehet kilépni. A hálószoba az udvarra néz, az előszobában beépített szekrények vannak. A konyha gépei a vételár részét képezik.",
  },
  {
    id: "balatonfured",
    city: "Balatonfüred",
    area: "Arács",
    kind: "Nyaraló",
    price: 132.9,
    size: 96,
    rooms: 4,
    plot: 520,
    gardenSize: 295,
    groundBedroom: true,
    garage: 1,
    utilities: 27800,
    common: 0,
    seller: "Magánszemély",
    photos: [16, 17, 15],
    details: {
      built: 2003,
      condition: "Felújított",
      material: "Tégla",
      levels: 1,
      bathrooms: 2,
      orientation: "Délnyugat",
      view: "Kert",
      heating: "Hőszivattyú",
      energy: "B",
      insulation: "15 cm",
      cooling: true,
      accessible: true,
      parking: "Zárt garázs",
      transit: "Busz",
      stopWalk: 6,
      shopWalk: 13,
      available: "Megállapodás szerint",
      listedDays: 51,
      originalPrice: 139.9,
      changedDays: 12,
    },
    text: "Egész évben használható nyaraló árnyékos terasszal, két hálószobával és külön vendégszobával. A kertben egy zárható tároló is helyet kapott.",
  },
  {
    id: "kelenfold",
    layout: "compact",
    gallery: true,
    district: "XI.",
    city: "Budapest",
    area: "Kelenföld",
    kind: "Lakás",
    price: 73.5,
    size: 48,
    rooms: 2,
    balcony: 4,
    floor: 2,
    lift: false,
    metro: 5,
    utilities: 17000,
    common: 12200,
    seller: "Ingatlanközvetítő",
    photos: [10, 68, 69],
    details: {
      built: 1957,
      condition: "Jó állapotú",
      material: "Tégla",
      levels: 3,
      bathrooms: 1,
      orientation: "Kelet",
      view: "Udvar",
      heating: "Gázkazán",
      energy: "D",
      insulation: "8 cm",
      cooling: false,
      accessible: false,
      parking: "Utcai parkolás",
      transit: "Busz",
      stopWalk: 2,
      shopWalk: 5,
      available: "Azonnal",
      listedDays: 9,
    },
    text: "Két külön nyíló szoba, ablakos konyha és reggel napos erkély tartozik a lakáshoz. A nappaliban galériát alakítottak ki. A második emeletre lépcső vezet. A metró pár perc séta.",
  },
  {
    id: "erd",
    city: "Érd",
    area: "Parkváros",
    kind: "Ház",
    price: 114.9,
    size: 117,
    rooms: 4,
    plot: 700,
    gardenSize: 430,
    groundBedroom: false,
    garage: 2,
    utilities: 34600,
    common: 0,
    seller: "Magánszemély",
    photos: [12, 13, 14],
    details: {
      built: 2011,
      condition: "Jó állapotú",
      material: "Tégla",
      levels: 2,
      bathrooms: 2,
      orientation: "Délkelet",
      view: "Kert",
      heating: "Gázkazán",
      energy: "C",
      insulation: "10 cm",
      cooling: true,
      accessible: false,
      parking: "Dupla garázs",
      transit: "Busz",
      stopWalk: 5,
      shopWalk: 9,
      available: "45 napon belül",
      listedDays: 23,
      originalPrice: 119,
      changedDays: 6,
    },
    text: "Kétszintes családi ház közvetlen kertkapcsolattal. Az alsó szinten tágas nappali és konyha, az emeleten három háló található. A zárt garázsban két autónak van hely.",
  },
  {
    id: "belvaros",
    gallery: true,
    district: "V.",
    city: "Budapest",
    area: "Belváros",
    kind: "Lakás",
    price: 69.9,
    size: 35,
    rooms: 1,
    floor: 1,
    lift: false,
    metro: 4,
    utilities: 17600,
    common: 10200,
    seller: "Magánszemély",
    photos: [11, 70],
    details: {
      built: 1910,
      condition: "Felújított",
      material: "Tégla",
      levels: 4,
      bathrooms: 1,
      orientation: "Északkelet",
      view: "Belső udvar",
      heating: "Elektromos panel",
      energy: "E",
      insulation: "Nincs adat",
      cooling: false,
      accessible: false,
      parking: "Fizetős utcai",
      transit: "Villamos",
      stopWalk: 3,
      shopWalk: 2,
      available: "Azonnal",
      listedDays: 18,
    },
    text: "Csendes udvarra néző galériás garzon a belvárosban, nagy ablakokkal és külön konyhával. A lakáshoz a pincében saját tároló tartozik.",
  },
  {
    id: "sasad",
    gallery: false,
    district: "XI.",
    city: "Budapest",
    area: "Sasad",
    kind: "Lakás",
    price: 135,
    size: 76,
    rooms: 3,
    balcony: 12,
    floor: 2,
    lift: true,
    utilities: 21900,
    common: 24200,
    seller: "Ingatlanközvetítő",
    photos: [18, 19],
    details: {
      built: 2020,
      condition: "Újszerű",
      material: "Tégla",
      levels: 3,
      bathrooms: 1,
      orientation: "Délnyugat",
      view: "Panoráma",
      heating: "Hőszivattyú",
      energy: "A",
      insulation: "18 cm",
      cooling: true,
      accessible: true,
      parking: "Udvari beálló",
      transit: "Busz",
      stopWalk: 4,
      shopWalk: 7,
      available: "60 napon belül",
      listedDays: 33,
      originalPrice: 139,
      changedDays: 7,
    },
    text: "Tágas nappali, két háló és étkezős konyha egy kis lakóközösségű házban. A széles erkélyre a nappaliból és a nagyobbik hálóból is ki lehet jutni.",
  },
  {
    id: "siofok",
    soon: true,
    city: "Siófok",
    area: "Aranypart",
    kind: "Nyaraló",
    price: 164.9,
    size: 127,
    rooms: 4,
    plot: 615,
    gardenSize: 315,
    groundBedroom: false,
    garage: 1,
    utilities: 35800,
    common: 0,
    seller: "Ingatlanközvetítő",
    photos: [20, 71],
    details: {
      built: 2018,
      condition: "Újszerű",
      material: "Könnyűszerkezet",
      levels: 2,
      bathrooms: 2,
      orientation: "Nyugat",
      view: "Medence és kert",
      heating: "Hőszivattyú",
      energy: "B",
      insulation: "15 cm",
      cooling: true,
      accessible: false,
      parking: "Zárt garázs",
      transit: "Busz",
      stopWalk: 6,
      shopWalk: 10,
      available: "30 napon belül",
      listedDays: 17,
    },
    text: "Medencés nyaraló fedett terasszal. A három hálószoba az emeleten, a közös terek a kert szintjén helyezkednek el.",
  },
  {
    id: "budafok",
    city: "Budapest",
    district: "XXII.",
    area: "Budafok",
    kind: "Ház",
    price: 172,
    size: 143,
    rooms: 5,
    plot: 640,
    gardenSize: 260,
    groundBedroom: true,
    garage: 1,
    utilities: 42100,
    common: 0,
    seller: "Magánszemély",
    photos: [21, 72, 73],
    details: {
      built: 2006,
      condition: "Jó állapotú",
      material: "Tégla",
      levels: 2,
      bathrooms: 2,
      orientation: "Dél",
      view: "Kert",
      heating: "Gázkazán",
      energy: "C",
      insulation: "12 cm",
      cooling: true,
      accessible: false,
      parking: "Zárt garázs",
      transit: "Busz",
      stopWalk: 8,
      shopWalk: 12,
      available: "90 napon belül",
      listedDays: 39,
      originalPrice: 179.5,
      changedDays: 18,
    },
    text: "Az öt szobából egy háló a földszinten van. Az emeleten külön fürdő és gardrób várja az új lakókat. A nappaliból a medencéhez és a teraszra is ki lehet lépni.",
  },
  ...budapestFlats,
]

export const amount = (n: number) => n.toLocaleString("hu-HU")
export const money = (n: number) => amount(Math.round(n)) + " Ft"
export const price = (n: number) => amount(n) + " M Ft"
export const perMeter = (h: Pick<Home, "price" | "size">) =>
  (h.price * 1e6) / h.size
export const address = (h: Home) =>
  [h.city, h.district && h.district + " kerület", h.area]
    .filter(Boolean)
    .join(", ")
export const photo = (id: number) => "/homes/" + id + ".jpg"
export const buda = (h: Pick<Home, "district">) =>
  ["I.", "II.", "III.", "XI.", "XII.", "XXII."].includes(h.district ?? "")
export const lake = (h: Pick<Home, "city">) =>
  ["Balatonfüred", "Siófok"].includes(h.city)

export const priceDrop = (h: Home) =>
  Math.max(
    0,
    Math.round(((h.details.originalPrice ?? h.price) - h.price) * 100) / 100
  )

export function homePhoto(h: Home, index: number) {
  return h.uploaded?.[index] ?? photo(h.photos[index]!)
}
export const rentAmount = (h: Home) => Math.round(h.price * 1e6)
export const homePrice = (h: Home) =>
  h.lease ? money(rentAmount(h)) + "/hó" : price(h.price)
export const depositAmount = (h: Home) =>
  rentAmount(h) * (h.lease?.deposit ?? 0)
