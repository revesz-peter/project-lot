import { Marketplace } from "@/components/marketplace"
import { cookies } from "next/headers"
import { pageTitle } from "@/lib/page-title"
import { shared } from "@/lib/share"
import { robots } from "@/lib/seo"

export async function generateMetadata() {
  const en = (await cookies()).get("lot-lang")?.value === "en"
  const title = pageTitle(new URLSearchParams(), en, undefined, true)
  return {
    title,
    description: en
      ? "Searching and listing homes is free, with no commission. See what the optional Buyer Radar will add."
      : "A keresés és a hirdetés ingyenes, jutalék nélkül. Nézd meg, mit ad majd hozzá a választható Vevőradar.",
    alternates: { canonical: "/pricing" },
    robots: robots(true),
    openGraph: { ...shared, title, url: "/pricing" },
  }
}
export default function PricingPage() {
  return <Marketplace pricing />
}
