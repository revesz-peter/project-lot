import type { Metadata } from "next"
import { cookies } from "next/headers"
import { connection } from "next/server"
import { Marketplace } from "@/components/marketplace"
import { identity, transaction } from "@/lib/account-db"
import { catalogue, preview } from "@/lib/listing-db"
import { PublicCatalogue } from "@/lib/public-catalogue"
import { homes, homePhoto } from "@/lib/homes"
import { catalogHome, rentalExamples } from "@/lib/rentals"
import { homeSummary, pageTitle } from "@/lib/page-title"
import { listingId } from "@/lib/publication"
import { shared } from "@/lib/share"

async function linkedHome(params: URLSearchParams) {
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
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/">): Promise<Metadata> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    const first = Array.isArray(value) ? value[0] : value
    if (first !== undefined) params.set(key, first)
  }
  const en = (await cookies()).get("lot-lang")?.value === "en"
  const home = await linkedHome(params)
  const title = pageTitle(params, en, home)
  if (!home) {
    const description =
      params.get("view") !== "elado"
        ? undefined
        : en
          ? "See what your home could be worth and list it for free."
          : "Nézd meg, mennyit érhet az otthonod, és hirdesd meg díjmentesen."
    return {
      title,
      ...(description && { description }),
      openGraph: { ...shared, title, ...(description && { description }) },
    }
  }
  const description = homeSummary(home, en)
  const image = homePhoto(home, 0)
  return {
    title,
    description,
    openGraph: { ...shared, title, description, images: [image] },
    twitter: { card: "summary_large_image", images: [image] },
  }
}

export default async function Page() {
  await connection()
  const user = await identity()
  const feed = await transaction(user, (db) => catalogue(db, user)).catch(
    () => {
      console.error("Public listing feed unavailable")
      return null
    }
  )
  return (
    <PublicCatalogue value={feed}>
      <Marketplace />
    </PublicCatalogue>
  )
}
