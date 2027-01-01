import { strict as assert } from "node:assert"
import { existsSync, readFileSync } from "node:fs"
import {
  homes,
  buda,
  rentAmount,
  depositAmount,
  priceDrop,
  type Home,
} from "../../lib/homes"
import {
  market,
  marketSummary,
  budapest,
  countyValue,
  weeks,
} from "../../lib/district-market"
import { countyForTown, districtNames, parse, matches } from "../../lib/search"
import { sellerAdvice, sellerAnswer } from "../../lib/seller-answer"
import { viewSeries, type Report } from "../../lib/reach"
import { blank } from "../../lib/seller"
import { homeValue } from "../../lib/home-value"
import {
  catalogHome,
  rentalExamples,
  costs,
  fitsRental,
  parseRent,
} from "../../lib/rentals"
import { monthly } from "../../lib/lea"
import { homeSummary, pageTitle } from "../../lib/page-title"
import { english } from "../../lib/english"
import { areas, areaSearch } from "../../lib/areas"
import { canonical, jsonLd, listingData } from "../../lib/seo"

const { hungary } = JSON.parse(readFileSync("lib/regions.json", "utf8"))
const photos = JSON.parse(readFileSync("lib/photo-index.json", "utf8"))
assert.deepEqual(
  market.map((r) => r.name),
  districtNames
)
for (const row of market) {
  assert.equal(row.history.length, weeks.length)
  assert.equal(row.history.at(-1), row.price)
  assert.ok(row.history.every((n) => n > 0))
  assert.ok(row.saleCount > 0 && row.rentCount > 0)
  assert.ok(Math.abs(row.rent * 1000 - row.rentMeter * 50) < 0.001)
  assert.ok(Math.abs(row.yield - (1.2 * row.rentMeter) / row.price) < 0.001)
  assert.ok(
    homes.some((h) => matches(h, { place: row.name })),
    row.name
  )
}
for (const { name } of hungary.areas) {
  assert.ok(countyValue(name, "price") > 0, name)
  assert.ok(countyValue(name, "rentMeter") > 0, name)
}
assert.equal(marketSummary([]), budapest)
assert.equal(countyValue("Budapest", "price"), budapest.price)
const selection = marketSummary(["IV. kerület", "XXI. kerület"])
assert.equal(
  selection.rentMeter,
  (market[3]!.rentMeter + market[20]!.rentMeter) / 2
)
const flat = { ...blank, city: "Budapest", district: "XI.", size: "60" }
assert.equal(
  homeValue(flat)!.amount,
  Math.round((market[10]!.price * 60) / 1000) * 1e6
)
assert.equal(homeValue({ ...flat, kind: "Ház" }), undefined)
assert.equal(homeValue({ ...flat, city: "Szeged" }), undefined)
assert.equal(homeValue({ ...flat, size: "" }), undefined)
assert.equal(selection.saleCount, market[3]!.saleCount + market[20]!.saleCount)
const rentals = rentalExamples.map(catalogHome)
const all = [...homes, ...rentals]
assert.equal(new Set(all.map((h) => h.id)).size, all.length)
for (const h of all) {
  assert.ok(
    h.size > 0 && h.price > 0 && h.rooms >= 1 && h.photos.length >= 2,
    h.id
  )
  assert.ok(
    h.floor === undefined || (h.floor >= 0 && h.floor <= h.details.levels)
  )
  assert.ok(english[h.text], h.id)
  for (const id of h.photos) {
    assert.ok(existsSync("public/homes/" + id + ".jpg"))
    assert.equal(photos[id - 1].ranked.length, photos.length - 1)
  }
  if (h.details.originalPrice) assert.ok(priceDrop(h) > 0)
}
for (const ad of rentalExamples) {
  const h = catalogHome(ad)
  const figures = costs(ad, ad.lease)
  assert.equal(rentAmount(h), +ad.cost)
  assert.equal(monthly(h), figures.monthly)
  assert.equal(depositAmount(h), figures.deposit)
  assert.equal(priceDrop(h), 0)
  assert.ok(h.details.condition !== "Felújítandó")
}
assert.equal(buda({ district: "III." }), true)
assert.ok(homes.some((h) => matches(h, parse("Kőbánya garzon 30 millióig"))))
assert.ok(
  homes.some((h) => matches(h, parse("Studio in district 21 up to 35 million")))
)
const low = homes.filter((h) => matches(h, parse("Budapest 40 millióig")))
const lowRent = rentalExamples.filter((a) =>
  fitsRental(a, parseRent("Budapest 180 ezerig"))
)
assert.ok(low.length >= 5 && lowRent.length >= 6)
console.log(
  "PASS",
  market.length,
  "districts,",
  hungary.areas.length,
  "national map areas,",
  homes.length,
  "sale listings,",
  rentals.length,
  "rentals,",
  photos.length,
  "indexed images"
)
console.log(
  "PASS",
  low.length,
  "sales up to 40M Ft,",
  lowRent.length,
  "rentals up to 180k Ft/month"
)

type Outline = {
  name: string
  x: number
  y: number
  path: string
  box: [number, number, number, number]
}
const atlas: { areas: (Outline & { zones: Outline[] })[] } = JSON.parse(
  readFileSync("lib/budapest-boundaries.json", "utf8")
)
assert.equal(atlas.areas.length, market.length)
let streets = 0
let zones = 0
for (const row of market) {
  const d = JSON.parse(
    readFileSync("public/budapest/" + row.district + ".json", "utf8")
  )
  assert.equal(d.name, row.name)
  const shape = atlas.areas.find((area) => area.name === row.name)
  assert.ok(shape, row.name)
  assert.deepEqual(
    shape.zones.map((z) => z.name),
    d.zones.map((z: Outline) => z.name)
  )
  assert.equal(new Set(shape.zones.map((z) => z.name)).size, shape.zones.length)
  for (const item of [shape, ...shape.zones]) {
    const [left, top, w, h] = item.box
    assert.match(item.path, /^M[0-9 ,MZ-]+Z$/)
    assert.ok(
      item.x >= left &&
        item.x <= left + w &&
        item.y >= top &&
        item.y <= top + h,
      item.name
    )
  }
  assert.ok(d.zones.length > 0 && d.cells.length > 0)
  for (const s of d.streets) {
    assert.ok(s.price > 0 && s.sales > 0 && s.path.startsWith("M"), s.name)
    assert.ok(s.areas.length && s.areas.every((i: number) => d.zones[i]))
  }
  for (const z of d.zones)
    assert.ok(z.path && z.box[2] > 0 && z.box[3] > 0, z.name)
  streets += d.streets.length
  zones += d.zones.length
}
assert.equal(streets, 1910)
assert.equal(zones, 222)
assert.equal(
  homes.filter((h) => matches(h, { place: "I. kerület · Víziváros" })).length,
  1
)
assert.equal(
  homes.filter((h) => matches(h, { place: "II. kerület · Víziváros" })).length,
  0
)
console.log(
  "PASS",
  streets,
  "district-street averages,",
  zones,
  "neighbourhood areas"
)

const nationalAtlas = JSON.parse(readFileSync("lib/hungary.json", "utf8"))
assert.equal(nationalAtlas.areas.length, 20)
const seen = new Set<string>()
let annualPrices = 0
let priced = 0,
  asking = 0,
  leases = 0
for (const county of nationalAtlas.areas) {
  assert.ok(county.sold > 0 && county.sales >= 3)
  assert.ok(countyValue(county.name, "price") > 0)
  if (county.name === "Budapest") continue
  const towns = JSON.parse(
    readFileSync("public/municipalities/" + county.id + ".json", "utf8")
  )
  assert.ok(towns.length)
  for (const town of towns) {
    const {
      name,
      box: [left, top, w, h],
      x,
      y,
      path,
      sold,
      sales,
    } = town
    assert.ok(!seen.has(name), name)
    seen.add(name)
    assert.equal(countyForTown(name), county.name)
    assert.match(path, /^M[0-9 ,Mz]+z$/)
    assert.ok(x >= left && x <= left + w && y >= top && y <= top + h, name)
    assert.equal(sold === undefined, sales === undefined)
    if (sold !== undefined) {
      assert.ok(sold > 0 && sales >= 3, name)
      priced++
    }
    if (town.previous) {
      assert.ok(sold > 0 && town.previous > 0)
      annualPrices++
    }
    if (town.price > 0) asking++
    if (town.rentMeter > 0) leases++
    if (name === "Érd")
      assert.deepEqual(
        [sold, sales, town.price, town.rentMeter],
        [893, 425, 1201.5, 4550]
      )
  }
}
assert.deepEqual([seen.size, priced, asking, leases], [3154, 1918, 36, 36])
assert.equal(
  homes.filter((h) => matches(h, { place: "Pest vármegye · Érd" })).length,
  1
)
assert.equal(
  homes.filter((h) => matches(h, { place: "Somogy vármegye · Érd" })).length,
  0
)
assert.equal(
  homes.filter((h) => matches(h, { place: "Heves vármegye · Balaton" })).length,
  0
)
assert.ok(homes.some((h) => matches(h, { place: "Balaton" })))
console.log(
  "PASS 19 counties,",
  seen.size,
  "municipalities,",
  priced,
  "sale means,",
  asking,
  "asking and",
  leases,
  "rent medians"
)

const ksh = JSON.parse(readFileSync("lib/ksh-sales.json", "utf8"))
for (const name of [
  ...districtNames,
  ...nationalAtlas.areas.map((a: { name: string }) => a.name),
]) {
  assert.equal(ksh[name].prices.length, 5)
  assert.ok(ksh[name].prices.every((v: number) => v > 0))
  assert.ok(ksh[name].sales >= 3)
}
assert.equal(annualPrices, 1181)
assert.equal(ksh["I. kerület"].prices[4], 1485)
assert.equal(ksh.Budapest.sales, 29296)
console.log(
  "PASS KSH 2021–2025 for 43 areas,",
  annualPrices,
  "municipal annual comparisons"
)

import { refineSearch } from "../../lib/lea-search"
import { listingFact } from "../../lib/lea-facts"
assert.equal(parse("Pákozdon keresek házat").place, "Pákozd")
assert.equal(
  parse("Districts 11 and 13, at least 50 sqm").place,
  "XI., XIII. kerület"
)
assert.equal(parse("Districts 11 and 13, at least 50 sqm").size, 50)
const before = { place: "XI. kerület", max: 90, lift: true, balcony: true }
assert.deepEqual(
  refineSearch("nem kell lift, maximum 80 millió", before, false).next,
  { place: before.place, max: 80, balcony: true }
)
assert.deepEqual(refineSearch("remove the balcony", before, false).next, {
  place: before.place,
  max: 90,
  lift: true,
})
assert(refineSearch("minimum 100 millió", before, false).invalid)
assert.deepEqual(refineSearch("clear filters", before, false).next, {})
const lease = refineSearch(
  "rezsivel 310 ezerig, kisállattal",
  { place: "Pécs", rentMax: 250000 },
  true
)
assert.deepEqual(lease.next, {
  place: "Pécs",
  rentMax: 250000,
  totalMax: 310000,
  pets: true,
})
assert.equal(refineSearch("remove pets", lease.next, true).next.pets, undefined)
assert.equal(parseRent("2 havi kaució").depositMax, 2)
assert.match(
  listingFact("What are the utilities?", { ...homes[0]!, custom: true }, true),
  /doesn’t say/
)
console.log(
  "PASS Lea HU/EN location, budget, follow-up, reset, rental terms and unknown cost checks"
)

// Everyday phrases must keep every condition the site can filter.
const phrases: [string, ReturnType<typeof parse>][] = [
  ["két szoba Budán, 85 millióig", { place: "Buda", max: 85, rooms: 2 }],
  [
    "2 szobás lakás a 11. kerületben 70 és 90 millió között",
    { place: "XI. kerület", kind: "Lakás", min: 70, max: 90, rooms: 2 },
  ],
  [
    "flat in district 13 between 60 and 80 million",
    { place: "XIII. kerület", kind: "Lakás", min: 60, max: 80 },
  ],
  [
    "nagy családi ház garázzsal és kerttel a Balatonnál",
    { place: "Balaton", kind: "Ház", garage: true, garden: true },
  ],
  [
    "lakás 90-ig a XIII.-ban",
    { place: "XIII. kerület", kind: "Lakás", max: 90 },
  ],
  ["1 milliárd alatt villa", { kind: "Ház", max: 1000, strict: true }],
  ["másfél szobás lakás", { kind: "Lakás", rooms: 1.5 }],
  ["2 és fél szoba", { rooms: 2.5 }],
  [
    "3 bedroom house under 150 million",
    { kind: "Ház", rooms: 3, max: 150, strict: true },
  ],
  ["60 m²-ig", { maxSize: 60 }],
  ["85 000 000-ig", { max: 85 }],
  ["85 000 000 Ft", { max: 85 }],
  ["lakás a villamos közelében", { kind: "Lakás" }],
]
for (const [text, expected] of phrases)
  assert.deepEqual(parse(text), expected, text)
const dog = parseRent("flat to rent under 250k with a dog")
assert.equal(dog.pets, true)
assert.equal(dog.rentMax, 250000)
const range = parseRent("albérlet 200 és 300 ezer között")
assert.equal(range.rentMin, 200000)
assert.equal(range.rentMax, 300000)

const ad = { ...blank, id: "x", city: "Budapest", cost: "80", photos: ["a"] }
const figures: Report = {
  views: { "2026-12-30": 4, "2026-12-01": 2, "2026-11-30": 7 },
  today: "2026-12-30",
  saves: 3,
  enquiries: 2,
  visits: 1,
  buyers: 15,
  reachable: null,
  soon: 5,
  prices: [
    { amount: 76000000, buyers: 25 },
    { amount: 80000000, buyers: 15 },
    { amount: 84000000, buyers: null },
  ],
  sent: false,
  delivered: null,
}
assert.deepEqual(
  [viewSeries(figures).total, viewSeries(figures).previous],
  [6, 7]
)
assert.match(
  sellerAnswer("Hányan keresnek ilyet?", ad, figures),
  /15 regisztrált/
)
assert.match(sellerAnswer("Jó az ár?", ad, figures), /76 M Ft áron 25\+/)
assert.match(
  sellerAnswer("Is the price right?", ad, figures, true),
  /76 M Ft: 25\+/
)
assert.match(sellerAnswer("Hányan látták?", ad, figures), /6 látogató/)
assert.match(sellerAnswer("Elküldhetem nekik?", ad, figures), /5-nél kevesebb/)
assert.match(
  sellerAnswer("How many people want this?", ad, figures, true),
  /at least 15/
)
assert.match(sellerAnswer("Mennyi lesz az infláció?", ad, figures), /nem tudom/)
assert.match(sellerAnswer("Jó az ár?", ad, null), /közzé/)
assert.equal(sellerAdvice(ad).length, 4)
console.log("PASS everyday search phrases and seller answers from real counts")

const link = new URLSearchParams("home=lagymanyos")
assert.match(pageTitle(link, false, homes[0]), /Lágymányos · 104,9 M Ft/)
assert.match(pageTitle(link, true, homes[0]), /XI district/)
assert.match(homeSummary(homes[0]!, false), /Mintahirdetés/)
assert.match(pageTitle(new URLSearchParams("view=elado"), true), /List your/)
assert.match(pageTitle(link, false, homes[0]), /^Eladó lakás, Budapest/)
console.log("PASS page titles and link preview text")

const real = { ...homes[0]!, id: "live-" + crypto.randomUUID(), liveVersion: 1 }
const at = (query: string, home?: Home) =>
  canonical(new URLSearchParams(query), home)
assert.equal(at(""), "/")
assert.equal(at("utm_source=x&fbclid=1"), "/")
assert.equal(at("view=kereses"), "/?view=kereses&all=1")
assert.equal(at("view=kiado"), "/?view=kiado")
assert.equal(at("home=" + real.id, real), "/?home=" + real.id)
for (const query of [
  "account=1",
  "view=kedvencek",
  "view=kereses&max=50",
  "view=elado&tab=leads",
  "home=missing",
])
  assert.equal(at(query), undefined, query)
assert.equal(at("home=lagymanyos", homes[0]), undefined)
assert(!jsonLd({ name: "</script>" }).__html.includes("<"))
assert.equal(listingData(real, "a", "b").offers.price, 104900000)
assert.equal(areas.length, 43)
assert.equal(new Set(areas.map((a) => a.slug)).size, 43)
assert(areas.every((a) => /^[a-z]+(-[a-z]+)*$/.test(a.slug)))
assert.equal(
  areaSearch(
    "sale",
    areas.find((a) => a.slug === "budapest-xi-kerulet")!
  ),
  "/?view=kereses&place=XI.+ker%C3%BClet"
)
console.log("PASS public addresses, private views, listing data and area pages")
