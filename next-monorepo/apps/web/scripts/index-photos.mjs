// Offline demo index. Only read the existing photos, without changing assets.
import { PGlite } from "@electric-sql/pglite"
import { vector } from "@electric-sql/pglite-pgvector"
import { writeFile } from "node:fs/promises"
import sharp from "sharp"

const types = [
  "Nappali",
  "Háló",
  "Külső",
  "Külső",
  "Kert",
  "Kert",
  "Külső",
  "Nappali",
  "Fürdő",
  "Nappali",
  "Nappali",
  "Külső",
  "Külső",
  "Nappali",
  "Nappali",
  "Külső",
  "Külső",
  "Étkező",
  "Háló",
  "Medence",
  "Medence",
  "Nappali",
  "Előszoba",
  "Nappali",
  "Nappali",
  "Nappali",
  "Nappali",
  "Nappali",
  "Konyha",
  "Nappali",
  "Nappali",
  "Háló",
  "Háló",
  "Konyha",
  "Nappali",
  "Konyha",
  "Nappali",
  "Nappali",
  "Nappali",
  "Konyha",
  "Külső",
  "Nappali",
  "Nappali",
  "Nappali",
  "Háló",
  "Nappali",
  "Konyha",
  "Háló",
  "Nappali",
  "Nappali",
  "Nappali",
  "Nappali",
  "Előszoba",
  "Nappali",
  "Háló",
  "Nappali",
  "Konyha",
  "Nappali",
  "Nappali",
  "Nappali",
  "Konyha",
  "Nappali",
  "Háló",
  "Nappali",
  "Konyha",
  "Nappali",
  "Háló",
  "Háló",
  "Konyha",
  "Konyha",
  "Háló",
  "Nappali",
  "Háló",
]
const rooms = [...new Set(types)]
async function descriptor(id, type) {
  const { data, info } = await sharp(
    new URL("../public/homes/" + id + ".jpg", import.meta.url).pathname
  )
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true })
  const bins = Array(16).fill(0)
  const n = info.width * info.height
  for (let i = 0; i < n; i += 5) {
    const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]
    const v = Math.floor((r + g + b) / 96)
    bins[v] += 5 / n
    const dominant =
      Math.max(r, g, b) - Math.min(r, g, b) < 22
        ? 0
        : r >= g && r >= b
          ? 1
          : g >= b
            ? 2
            : 3
    bins[8 + dominant] += 5 / n
    const quadrant =
      Number(i % info.width > info.width / 2) + 2 * Number(i > n / 2)
    bins[12 + quadrant] += (((r + g + b) / 765) * 20) / n
  }
  return [...rooms.map((r) => (type === r ? 1.5 : 0)), ...bins]
}
const db = new PGlite({ extensions: { vector } })
try {
  await db.exec(
    "CREATE EXTENSION vector; CREATE TABLE photos(id integer PRIMARY KEY, embedding vector(" +
      (rooms.length + 16) +
      "));"
  )
  for (const [i, t] of types.entries()) {
    const embedding = await descriptor(i + 1, t)
    await db.query("INSERT INTO photos VALUES ($1,$2::vector)", [
      i + 1,
      JSON.stringify(embedding),
    ])
  }
  const { rows } = await db.query(
    "SELECT a.id, array_agg(b.id ORDER BY a.embedding <=> b.embedding, b.id) AS ranked FROM photos a JOIN photos b ON a.id <> b.id GROUP BY a.id ORDER BY a.id"
  )
  if (
    rows.length !== types.length ||
    rows.some((r) => r.ranked.length !== types.length - 1)
  )
    throw Error("Incomplete similarity index")
  await writeFile(
    new URL("../lib/photo-index.json", import.meta.url),
    JSON.stringify(
      rows.map((r) => ({ type: types[r.id - 1], ranked: r.ranked }))
    ) + "\n"
  )
} finally {
  await db.close()
}
