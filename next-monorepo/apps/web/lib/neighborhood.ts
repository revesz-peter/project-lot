import type { Home } from "./homes"

// Illustrative weekday morning journeys. Each row is a district or town,
// each column is a destination. These are deliberately independent of GPS.
export const hubs = [
  "Deák Ferenc tér",
  "Kelenföld vasútállomás",
  "Váci út · Göncz Árpád városközpont",
] as const
export const modes = ["Tömegközlekedés", "Autó", "Kerékpár"] as const
const minutes: number[][] = [
  [16, 24, 29],
  [25, 32, 28],
  [28, 44, 19],
  [24, 42, 13],
  [7, 19, 15],
  [9, 27, 17],
  [12, 24, 22],
  [16, 23, 26],
  [18, 26, 32],
  [32, 42, 41],
  [19, 10, 32],
  [23, 28, 39],
  [15, 34, 10],
  [24, 38, 25],
  [34, 49, 26],
  [39, 52, 43],
  [45, 61, 55],
  [42, 50, 53],
  [28, 38, 41],
  [32, 42, 45],
  [31, 41, 48],
  [38, 22, 55],
  [43, 54, 60],
]
const towns: Record<string, number[]> = {
  Érd: [51, 27, 71],
  Siófok: [108, 87, 130],
  Balatonfüred: [139, 117, 161],
}
const romans =
  "I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI XXII XXIII".split(
    " "
  )
export const districtIndex = (name: string) =>
  romans.indexOf(name.split(".")[0]!)
export const areaOf = (h: Pick<Home, "district" | "city">) =>
  h.district ? h.district + " kerület" : h.city
export function journey(area: string, destination: number, mode: number) {
  const base = (minutes[districtIndex(area)] ?? towns[area])?.[destination]
  if (base === undefined || (mode === 2 && base > 80)) return undefined
  return mode === 0
    ? base
    : Math.round(mode === 1 ? base * 0.72 + 6 : base * 1.12)
}
export function unpackTrip(trip?: string) {
  const [hub, mode, limit] = (trip ?? "").split("-").map(Number)
  return hub !== undefined &&
    hubs[hub] &&
    mode !== undefined &&
    modes[mode] &&
    limit &&
    limit > 0 &&
    limit <= 180
    ? { hub, mode, limit }
    : undefined
}
export function tripLabel(trip: string) {
  const t = unpackTrip(trip)
  return t
    ? hubs[t.hub] + " · " + modes[t.mode] + " · " + t.limit + " percen belül"
    : ""
}
export const soundSources = [
  "Közúti forgalom",
  "Vasút",
  "Villamos",
  "Éjszakai forgalom",
]
export function environment(area: string) {
  const i = districtIndex(area)
  const index = i >= 0 ? i : area === "Érd" ? 23 : area === "Siófok" ? 24 : 25
  const noise = [
    54, 48, 57, 58, 66, 69, 68, 64, 61, 60, 55, 47, 63, 59, 57, 51, 50, 62, 56,
    59, 60, 53, 52, 53, 58, 49,
  ][index]!
  const offers = [
    2, 2, 4, 3, 2, 1, 2, 4, 5, 3, 6, 2, 5, 4, 3, 3, 2, 3, 4, 2, 2, 3, 2, 3, 2,
    3,
  ][index]!
  return {
    noise,
    source: soundSources[index === 5 || index === 6 ? 3 : index % 3],
    offers,
  }
}
