import type { Metadata } from "next"
import { cookies } from "next/headers"
import { connection } from "next/server"
import { cache } from "react"
import { Marketplace } from "@/components/marketplace"
import { identity, transaction } from "@/lib/account-db"
import { catalogue, preview } from "@/lib/listing-db"
import { PublicCatalogue } from "@/lib/public-catalogue"
import { homes, homePhoto } from "@/lib/homes"
import { catalogHome, rentalExamples } from "@/lib/rentals"
import { homeSummary, homeTitle, pageTitle } from "@/lib/page-title"
import { listingId } from "@/lib/publication"
import { shared } from "@/lib/share"
import { canonical, jsonLd, listingData, robots, siteData } from "@/lib/seo"

const linkedHome = cache(async (query: string) => {
  const params = new URLSearchParams(query)
  const rent = params.get("view") === "kiado"
  const key = params.get(rent ? "listing" : "home")
  if (!key) return
  if (listingId(key)) {
    const ad = await transaction(null, (db) => preview(db, key)).catch(
      () => null
    )
    return ad ? catalogHome(ad) : undefined
  }
  if (!rent) return homes.find((h) => h.id === key)
  const ad = rentalExamples.find((a) => a.id === key)
  return ad && catalogHome(ad)
})

async function read(searchParams: PageProps<"/">["searchParams"]) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    const first = Array.isArray(value) ? value[0] : value
    if (first !== undefined) params.set(key, first)
  }
  const en = (await cookies()).get("lot-lang")?.value === "en"
  const home = await linkedHome(params.toString())
  return { params, en, home, path: canonical(params, home) }
}

// Hungarian, English. The layout describes the home page.
const summaries: Record<string, [string, string] | undefined> = {
  elado: [
    "Nézd meg, mennyit érhet az otthonod, és hirdesd meg díjmentesen.",
    "See what your home could be worth and list it for free.",
  ],
  kereses: [
    "Eladó lakások és házak Budapesten és vidéken. Szűrj ár, méret és környék szerint, és írj közvetlenül a hirdetőnek.",
    "Flats and houses for sale in Budapest and across Hungary. Filter by price, size and area, and message the seller directly.",
  ],
  kiado: [
    "Kiadó lakások és albérletek Budapesten és vidéken. Szűrj bérleti díj, méret és környék szerint, és írj közvetlenül a hirdetőnek.",
    "Flats and houses for rent in Budapest and across Hungary. Filter by rent, size and area, and message the owner directly.",
  ],
  terkep: [
    "Lakásárak és bérleti díjak térképen: Budapest kerületei és a vármegyék négyzetméterárai egy helyen.",
    "Property prices and rents on a map: price per square metre in Budapest’s districts and Hungary’s counties.",
  ],
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/">): Promise<Metadata> {
  const { params, en, home, path } = await read(searchParams)
  const address: Metadata = {
    robots: robots(!!path),
    ...(path && { alternates: { canonical: path } }),
  }
  const url = path && { url: path }
  const title = pageTitle(params, en, home)
  if (!home) {
    const description = summaries[params.get("view") ?? ""]?.[en ? 1 : 0]
    return {
      ...address,
      title,
      ...(description && { description }),
      openGraph: {
        ...shared,
        ...url,
        title,
        ...(description && { description }),
      },
    }
  }
  const description = homeSummary(home, en)
  const image = homePhoto(home, 0)
  return {
    ...address,
    title,
    description,
    openGraph: { ...shared, ...url, title, description, images: [image] },
    twitter: { card: "summary_large_image", images: [image] },
  }
}

export default async function Page({ searchParams }: PageProps<"/">) {
  await connection()
  const { home, path } = await read(searchParams)
  const user = await identity()
  const feed = await transaction(user, (db) => catalogue(db, user)).catch(
    () => {
      console.error("Public listing feed unavailable")
      return null
    }
  )
  return (
    <PublicCatalogue value={feed}>
      {(path === "/" || (path && home)) && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd(
            home
              ? listingData(
                  home,
                  homeTitle(home, false),
                  homeSummary(home, false)
                )
              : siteData
          )}
        />
      )}
      <Marketplace />
    </PublicCatalogue>
  )
}
