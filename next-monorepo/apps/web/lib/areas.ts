import { budapest, counties, market } from "./district-market"
import { normalize, searchUrl } from "./search"
import { rentUrl } from "./rentals"

export type Deal = "sale" | "rent"
export type Area = (typeof market)[number] & { slug: string; title: string }

const slug = (name: string) =>
  normalize(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

// Public pages with one fixed address per place. Keep the slugs stable.
export const areas: Area[] = [
  { ...budapest, slug: "budapest", title: "Budapest" },
  ...market.map((row) => ({
    ...row,
    slug: slug("budapest " + row.name),
    title: "Budapest " + row.name,
  })),
  ...counties
    .filter((row) => row.name !== budapest.name)
    .map((row) => ({
      ...row,
      slug: slug(row.name),
      title: row.name,
    })),
]
export const areaUrl = (deal: Deal, slug: string) =>
  (deal === "sale" ? "/elado-lakas/" : "/kiado-lakas/") + slug
export function areaSearch(deal: Deal, area: Area) {
  const place = area.slug === "budapest" ? "Budapest" : area.name
  return "/" + (deal === "sale" ? searchUrl({ place }) : rentUrl({ place }))
}
