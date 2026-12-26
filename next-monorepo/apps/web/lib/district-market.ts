import { districtNames } from "./search"

// Fictional quarterly asking prices in thousand HUF/m², monthly long-term
// rent for 50 m² in thousand HUF and median active days. Independent of homes.
type Sample = [string, number, number, number, number, number, number, number]
const series: Sample[] = [
  ["Várkerület", 1760, 1800, 1790, 1850, 1880, 325, 63],
  ["II. kerület", 1620, 1650, 1710, 1700, 1750, 318, 74],
  ["Óbuda-Békásmegyer", 1140, 1190, 1170, 1220, 1250, 248, 49],
  ["Újpest", 990, 1010, 1030, 1080, 1100, 218, 43],
  ["Belváros-Lipótváros", 2030, 2060, 2010, 2000, 1990, 350, 85],
  ["Terézváros", 1500, 1470, 1440, 1460, 1480, 273, 69],
  ["Erzsébetváros", 1320, 1330, 1350, 1340, 1380, 252, 62],
  ["Józsefváros", 1100, 1130, 1150, 1230, 1250, 241, 47],
  ["Ferencváros", 1270, 1320, 1310, 1390, 1440, 271, 39],
  ["Kőbánya", 910, 960, 970, 990, 1020, 204, 52],
  ["Újbuda", 1420, 1480, 1470, 1530, 1580, 288, 41],
  ["Hegyvidék", 1760, 1790, 1810, 1850, 1910, 314, 79],
  ["XIII. kerület", 1370, 1410, 1400, 1490, 1520, 280, 37],
  ["Zugló", 1180, 1200, 1270, 1290, 1340, 252, 46],
  ["XV. kerület", 940, 970, 960, 980, 1020, 203, 53],
  ["XVI. kerület", 1090, 1110, 1140, 1120, 1170, 232, 68],
  ["Rákosmente", 900, 940, 920, 970, 980, 193, 70],
  ["Pestszentlőrinc-Pestszentimre", 970, 990, 1020, 1060, 1050, 212, 56],
  ["Kispest", 930, 970, 960, 1030, 1060, 215, 48],
  ["Pesterzsébet", 870, 900, 930, 910, 940, 189, 62],
  ["Csepel", 830, 860, 900, 940, 950, 188, 51],
  ["Budafok-Tétény", 1100, 1130, 1150, 1190, 1170, 226, 66],
  ["Soroksár", 840, 820, 850, 860, 890, 173, 81],
]
export function median(values: number[]) {
  const sorted = values.slice().sort((a, b) => a - b)
  const i = Math.floor(values.length / 2)
  return sorted.length % 2 ? sorted[i]! : (sorted[i - 1]! + sorted[i]!) / 2
}
export const market = series.map(
  ([area, q1, q2, q3, q4, price, rent, days], i) => ({
    name: districtNames[i]!,
    area,
    history: [q1, q2, q3, q4, price],
    price,
    rent,
    days,
    growth: 100 * (price / q1 - 1),
    yield: (100 * 12 * rent) / (50 * price),
  })
)
export const layers = {
  growth: { title: "Árváltozás", breaks: [0, 6, 10], unit: "%" },
  price: { title: "Irányár/m²", breaks: [1000, 1300, 1600], unit: " e Ft" },
  rent: { title: "Lakbér · 50 m²", breaks: [200, 240, 280], unit: " e Ft" },
  yield: { title: "Bruttó hozam", breaks: [4.2, 4.6, 4.9], unit: "%" },
  days: { title: "Hirdetési idő", breaks: [45, 55, 70], unit: " nap" },
  count: { title: "Találatok", breaks: [1, 2, 3], unit: " db" },
}
export type Layer = keyof typeof layers
export const layerKeys = Object.keys(layers) as Layer[]
export function valueLabel(layer: Layer, n: number) {
  return (
    (layer === "growth" && n > 0 ? "+" : "") +
    n.toLocaleString("hu-HU", { maximumFractionDigits: 1 }) +
    layers[layer].unit
  )
}
