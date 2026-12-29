import type { Home } from "./homes"
export type Room = {
  name: string
  x: number
  y: number
  w: number
  h: number
  photo?: number
}
export function layout(h: Home) {
  const large = h.layout === "large"
  const width = large ? 8.5 : 8
  const depth = h.size / width
  const split = (large ? 37 : 27) / depth
  const bottom = (large ? 25 : 16) / split
  const bath = 5 / (depth - bottom)
  const bedroom = (large ? 14 : 15) / (width - split)
  const rooms: Room[] = [
    {
      name: large ? "Nappali + konyha" : "Nappali",
      x: 0,
      y: 0,
      w: split,
      h: bottom,
      photo: 0,
    },
    {
      name: "Háló",
      x: split,
      y: 0,
      w: width - split,
      h: bedroom,
      photo: h.photos.length > 1 ? 1 : undefined,
    },
    {
      name: large ? "Szoba" : "Konyha",
      x: split,
      y: bedroom,
      w: width - split,
      h: depth - bedroom,
      photo: !large && h.photos.length > 2 ? 2 : undefined,
    },
    { name: "Fürdő", x: 0, y: bottom, w: bath, h: depth - bottom },
    { name: "Előtér", x: bath, y: bottom, w: split - bath, h: depth - bottom },
    {
      name: "Erkély",
      x: 0,
      y: -(h.balcony ?? 0) / split,
      w: split,
      h: (h.balcony ?? 0) / split,
    },
  ]
  return { rooms, width, depth, split, bottom, bath, bedroom }
}
export const meters = (n: number) =>
  n.toLocaleString("hu-HU", { maximumFractionDigits: 2 })
export function planAnswer(home: Home) {
  if (!home.layout)
    return "Ehhez az ingatlanhoz nincs alaprajz. A hirdetőtől érdemes méretezett rajzot kérni."
  return (
    "A mintaalaprajzon szereplő helyiségek · " +
    layout(home)
      .rooms.map((r) => r.name + " " + meters(r.h * r.w) + " m²")
      .join(", ") +
    ". " +
    (home.layout === "large"
      ? "A két külön nyíló szoba közül a kisebbik dolgozónak is alkalmas. A nappaliból nyílik az erkély."
      : "A galériás nappali és a konyha külön helyiség. A galéria belmagasságát érdemes megkérdezni.") +
    " Az Alaprajz nézetben távolságot is mérhetsz."
  )
}
