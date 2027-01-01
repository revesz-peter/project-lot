import type { MetadataRoute } from "next"
import { connection } from "next/server"
import { transaction } from "@/lib/account-db"
import { areas, areaUrl } from "@/lib/areas"
import { publishedKeys } from "@/lib/listing-db"
import { listingUrl } from "@/lib/publication"
import { site } from "@/lib/seo"

// Next writes addresses into the XML as they are.
const loc = (path: string) => (site + path).replaceAll("&", "&amp;")

// Only real listings. Examples are never offered to search engines.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()
  const live = await transaction(null, publishedKeys)
  return [
    ...[
      "/",
      "/?view=kereses&all=1",
      "/?view=kiado",
      "/?view=elado",
      "/?view=terkep",
      "/pricing",
    ].map((path) => ({
      url: loc(path),
    })),
    ...(["sale", "rent"] as const).flatMap((deal) =>
      areas.map(({ slug }) => ({ url: loc(areaUrl(deal, slug)) }))
    ),
    ...live.map(({ key, updated }) => ({
      url: loc(listingUrl(key)),
      lastModified: updated,
    })),
  ]
}
