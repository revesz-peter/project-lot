// Négyzetméterárak, 22 Dec 2026. See docs/budapest-market.md.
// Apartment medians in HUF/m² for weeks 40–52, monthly rent/m² and listing counts.
// The city row is published separately, not an average of district medians.
export const saleSource =
  "https://negyzetmeterarak.hu/statisztika?tipus=lakas&ugylet=elado"
export const rentSource =
  "https://negyzetmeterarak.hu/statisztika?tipus=lakas&ugylet=kiado"
export const kshSource =
  "https://www.ksh.hu/s/kiadvanyok/lakaspiaci-arak-lakasarindex-2026-ii-negyedev/"
export const weeks = [40, 42, 44, 46, 48, 50, 52] as const
type Snapshot = [
  string,
  string,
  [number, number, number, number, number, number, number],
  number,
  number,
  number,
]
const snapshots: Snapshot[] = [
  [
    "",
    "Budapest",
    [1511300, 1508930, 1504430, 1511440, 1510450, 1503830, 1505860],
    5580,
    32424,
    9926,
  ],
  [
    "I",
    "Várkerület",
    [1929370, 1913040, 1903400, 1901700, 1903320, 1918330, 1918330],
    5840,
    638,
    394,
  ],
  [
    "II",
    "II. kerület",
    [1838710, 1822600, 1813730, 1818770, 1830810, 1813550, 1809090],
    5700,
    1689,
    825,
  ],
  [
    "III",
    "Óbuda-Békásmegyer",
    [1413210, 1460500, 1462960, 1478850, 1488390, 1462620, 1452060],
    5340,
    1833,
    435,
  ],
  [
    "IV",
    "Újpest",
    [1229630, 1223980, 1223140, 1229990, 1238670, 1236000, 1241230],
    4870,
    1102,
    152,
  ],
  [
    "V",
    "Belváros-Lipótváros",
    [1988240, 2011080, 2000000, 1988240, 1982930, 1997500, 2000000],
    6670,
    1692,
    1014,
  ],
  [
    "VI",
    "Terézváros",
    [1603450, 1604230, 1600000, 1589900, 1585240, 1588560, 1582970],
    6100,
    1951,
    968,
  ],
  [
    "VII",
    "Erzsébetváros",
    [1550000, 1541670, 1542050, 1528570, 1523580, 1517750, 1512330],
    5470,
    2426,
    567,
  ],
  [
    "VIII",
    "Józsefváros",
    [1341480, 1362500, 1356000, 1352080, 1360990, 1357200, 1352080],
    5590,
    2355,
    690,
  ],
  [
    "IX",
    "Ferencváros",
    [1578950, 1564150, 1564100, 1584990, 1578510, 1561250, 1560530],
    5420,
    1705,
    676,
  ],
  [
    "X",
    "Kőbánya",
    [1134880, 1130100, 1146900, 1151920, 1150440, 1141070, 1157160],
    5000,
    1048,
    226,
  ],
  [
    "XI",
    "Újbuda",
    [1685710, 1672890, 1664100, 1689050, 1682880, 1671510, 1674130],
    5570,
    2724,
    938,
  ],
  [
    "XII",
    "Hegyvidék",
    [1810350, 1810350, 1794950, 1807540, 1800000, 1817790, 1801640],
    5560,
    1089,
    476,
  ],
  [
    "XIII",
    "XIII. kerület",
    [1666670, 1656520, 1649820, 1660930, 1664960, 1666700, 1673280],
    5850,
    5459,
    1248,
  ],
  [
    "XIV",
    "Zugló",
    [1417570, 1415090, 1417580, 1421150, 1410870, 1406060, 1410870],
    4890,
    2351,
    709,
  ],
  [
    "XV",
    "XV. kerület",
    [1184460, 1184460, 1169440, 1179250, 1183500, 1172820, 1190900],
    4720,
    953,
    85,
  ],
  [
    "XVI",
    "XVI. kerület",
    [1202130, 1224140, 1228610, 1230390, 1243700, 1236080, 1216670],
    4470,
    275,
    96,
  ],
  [
    "XVII",
    "Rákosmente",
    [1131500, 1131500, 1128350, 1108510, 1116670, 1105830, 1114870],
    4440,
    312,
    50,
  ],
  [
    "XVIII",
    "Pestszentlőrinc-Pestszentimre",
    [1201850, 1195830, 1191230, 1195830, 1187770, 1184620, 1189130],
    4600,
    693,
    101,
  ],
  [
    "XIX",
    "Kispest",
    [1286040, 1271360, 1267460, 1260470, 1257210, 1247730, 1173710],
    4780,
    511,
    81,
  ],
  [
    "XX",
    "Pesterzsébet",
    [1083010, 1086540, 1091550, 1080310, 1072930, 1072920, 1083170],
    4630,
    615,
    76,
  ],
  [
    "XXI",
    "Csepel",
    [1035940, 1038940, 1039460, 1041670, 1043640, 1039220, 1036900],
    4330,
    592,
    70,
  ],
  [
    "XXII",
    "Budafok-Tétény",
    [1280000, 1270910, 1270770, 1281430, 1281270, 1285710, 1291380],
    4730,
    241,
    32,
  ],
  [
    "XXIII",
    "Soroksár",
    [1202550, 1216220, 1216220, 1260950, 1264560, 1230440, 1264560],
    4890,
    170,
    15,
  ],
  [
    "",
    "Bács-Kiskun vármegye",
    [829440, 831580, 832290, 827820, 824870, 824660, 824880],
    3400,
    1384,
    144,
  ],
  [
    "",
    "Baranya vármegye",
    [894870, 897310, 892860, 890770, 887040, 883730, 881180],
    3660,
    3526,
    361,
  ],
  [
    "",
    "Békés vármegye",
    [526910, 537550, 526420, 518750, 511360, 524800, 542430],
    2200,
    538,
    43,
  ],
  [
    "",
    "Borsod-Abaúj-Zemplén vármegye",
    [592790, 584290, 583330, 580910, 575110, 579070, 578430],
    2900,
    1852,
    242,
  ],
  [
    "",
    "Csongrád-Csanád vármegye",
    [970150, 965150, 967190, 961820, 961380, 963160, 970150],
    3730,
    2624,
    300,
  ],
  [
    "",
    "Fejér vármegye",
    [935840, 936740, 935100, 931060, 932690, 927710, 923730],
    3800,
    1668,
    234,
  ],
  [
    "",
    "Győr-Moson-Sopron vármegye",
    [985150, 984850, 982760, 983170, 980980, 980000, 979310],
    3770,
    3050,
    586,
  ],
  [
    "",
    "Hajdú-Bihar vármegye",
    [1083690, 1084530, 1075390, 1086400, 1082990, 1079280, 1075970],
    4540,
    3416,
    828,
  ],
  [
    "",
    "Heves vármegye",
    [785250, 788020, 787610, 784580, 781160, 788370, 788370],
    2960,
    1161,
    174,
  ],
  [
    "",
    "Jász-Nagykun-Szolnok vármegye",
    [647060, 655360, 648750, 660380, 660380, 651000, 652730],
    2970,
    785,
    123,
  ],
  [
    "",
    "Komárom-Esztergom vármegye",
    [820750, 814290, 812500, 815220, 814290, 802720, 801790],
    3720,
    1501,
    244,
  ],
  [
    "",
    "Nógrád vármegye",
    [355760, 358330, 358330, 365070, 358970, 359830, 360000],
    3040,
    393,
    51,
  ],
  [
    "",
    "Pest vármegye",
    [1109840, 1105260, 1103510, 1099330, 1092590, 1090910, 1092970],
    4320,
    3049,
    503,
  ],
  [
    "",
    "Somogy vármegye",
    [1354240, 1343300, 1355730, 1347370, 1354240, 1357960, 1355090],
    3480,
    2948,
    288,
  ],
  [
    "",
    "Szabolcs-Szatmár-Bereg vármegye",
    [808100, 806290, 801960, 805260, 807350, 806290, 802190],
    3110,
    1236,
    145,
  ],
  [
    "",
    "Tolna vármegye",
    [713820, 710710, 709690, 712920, 714290, 719190, 721150],
    3170,
    613,
    106,
  ],
  [
    "",
    "Vas vármegye",
    [827590, 827070, 829240, 816360, 815330, 839250, 831480],
    3170,
    1147,
    115,
  ],
  [
    "",
    "Veszprém vármegye",
    [1077340, 1081460, 1062190, 1068500, 1046830, 1040280, 1041100],
    4210,
    2135,
    241,
  ],
  [
    "",
    "Zala vármegye",
    [808330, 815660, 820590, 815660, 813880, 813330, 817650],
    2930,
    1571,
    152,
  ],
]
// Time on market is a demo layer only.
const sampleDays: Record<string, number> = {
  "Pest vármegye": 58,
  "Szabolcs-Szatmár-Bereg vármegye": 81,
  "Hajdú-Bihar vármegye": 46,
  "Borsod-Abaúj-Zemplén vármegye": 79,
  "Nógrád vármegye": 94,
  "Heves vármegye": 66,
  "Békés vármegye": 85,
  "Csongrád-Csanád vármegye": 48,
  "Jász-Nagykun-Szolnok vármegye": 72,
  "Komárom-Esztergom vármegye": 61,
  "Győr-Moson-Sopron vármegye": 45,
  "Vas vármegye": 62,
  "Zala vármegye": 69,
  "Veszprém vármegye": 57,
  "Baranya vármegye": 60,
  "Somogy vármegye": 86,
  "Tolna vármegye": 74,
  "Bács-Kiskun vármegye": 63,
  "Fejér vármegye": 51,
  Várkerület: 63,
  "II. kerület": 74,
  "Óbuda-Békásmegyer": 49,
  Újpest: 43,
  "Belváros-Lipótváros": 85,
  Terézváros: 69,
  Erzsébetváros: 62,
  Józsefváros: 47,
  Ferencváros: 39,
  Kőbánya: 52,
  Újbuda: 41,
  Hegyvidék: 79,
  "XIII. kerület": 37,
  Zugló: 46,
  "XV. kerület": 53,
  "XVI. kerület": 68,
  Rákosmente: 70,
  "Pestszentlőrinc-Pestszentimre": 56,
  Kispest: 48,
  Pesterzsébet: 62,
  Csepel: 51,
  "Budafok-Tétény": 66,
  Soroksár: 81,
}
export function median(values: number[]) {
  const sorted = values.slice().sort((a, b) => a - b)
  const i = Math.floor(values.length / 2)
  return sorted.length % 2 ? sorted[i]! : (sorted[i - 1]! + sorted[i]!) / 2
}
const observations = snapshots.map(
  ([district, area, prices, rentMeter, saleCount, rentCount]) => {
    const price = prices[6] / 1000
    return {
      district,
      name: district ? district + ". kerület" : area,
      area,
      history: prices.map((n) => n / 1000),
      price,
      rent: rentMeter / 20,
      rentMeter,
      saleCount,
      rentCount,
      days: sampleDays[area] ?? 55,
      growth: 100 * (prices[6] / prices[0] - 1),
      yield: (1200 * rentMeter) / prices[6],
    }
  }
)
export const budapest = observations[0]!
export const market = observations.filter((row) => row.district)
const countyMarket = observations.filter((row) => !row.district)
export function marketSummary(names: string[], city = true) {
  if (city && !names.length) return budapest
  const selected = (city ? market : countyMarket).filter(
    (row) => !names.length || names.includes(row.name)
  )
  if (!selected.length) return budapest
  if (selected.length === 1) return selected[0]!
  const history = weeks.map((_, i) =>
    median(selected.map((r) => r.history[i]!))
  )
  const price = history[6]!
  const rentMeter = median(selected.map((r) => r.rentMeter))
  return {
    history,
    price,
    rentMeter,
    rent: rentMeter / 20,
    growth: 100 * (price / history[0]! - 1),
    yield: (1.2 * rentMeter) / price,
    saleCount: selected.reduce((sum, r) => sum + r.saleCount, 0),
    rentCount: selected.reduce((sum, r) => sum + r.rentCount, 0),
  }
}
export const layers = {
  noise: {
    title: "Zajterhelés",
    breaks: [50, 53, 56, 59, 62, 65],
    unit: " dB",
  },
  offers: {
    title: "Vevői verseny",
    breaks: [1, 2, 3, 4, 5, 6],
    unit: " ajánlat",
  },
  travel: {
    title: "Utazási idő",
    breaks: [10, 15, 20, 25, 30, 40],
    unit: " perc",
  },
  growth: {
    title: "Árváltozás",
    breaks: [-2, -1, -0.25, 0.25, 1, 2],
    unit: "%",
  },
  sold: {
    title: "Eladási ár/m²",
    breaks: [150, 250, 350, 475, 625, 850],
    unit: " e Ft",
  },
  price: {
    title: "Irányár/m²",
    breaks: [1150, 1250, 1350, 1500, 1650, 1800],
    unit: " e Ft",
  },
  rent: {
    title: "Lakbér · 50 m²",
    breaks: [225, 235, 250, 265, 280, 300],
    unit: " e Ft",
  },
  rentMeter: {
    title: "Lakbér/m²",
    breaks: [4500, 4700, 5000, 5300, 5600, 6000],
    unit: " Ft",
  },
  yield: {
    title: "Bruttó hozam",
    breaks: [3.8, 4, 4.2, 4.4, 4.6, 4.8],
    unit: "%",
  },
  days: {
    title: "Hirdetési idő",
    breaks: [40, 45, 50, 55, 60, 70],
    unit: " nap",
  },
  count: { title: "Találatok", breaks: [1, 2, 3], unit: " db" },
}
export type Layer = keyof typeof layers
export const layerKeys = Object.keys(layers) as Layer[]
export function compactFt(ft: number) {
  const value = Math.round(ft)
  return value >= 1e6
    ? (value / 1e6).toLocaleString("hu-HU", {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
      }) + " M Ft"
    : value >= 10000
      ? (value / 1000).toLocaleString("hu-HU", { maximumFractionDigits: 1 }) +
        " e Ft"
      : value.toLocaleString("hu-HU") + " Ft"
}
export function valueLabel(layer: Layer, n: number) {
  if (layer === "price" || layer === "sold" || layer === "rent")
    return compactFt(n * 1000)
  if (layer === "rentMeter") return compactFt(n)
  return (
    (layer === "growth" && n > 0 ? "+" : "") +
    n.toLocaleString("hu-HU", {
      maximumFractionDigits: layer === "growth" ? 2 : 1,
    }) +
    layers[layer].unit
  )
}

export const nationalLayers: Layer[] = [
  "sold",
  "price",
  "growth",
  "days",
  "count",
]
export function countyValue(name: string, key: Layer) {
  const row = countyMarket.find((row) => row.name === name)
  if (
    !row ||
    key === "sold" ||
    key === "noise" ||
    key === "offers" ||
    key === "travel" ||
    key === "count"
  )
    return 0
  return row[key]
}
