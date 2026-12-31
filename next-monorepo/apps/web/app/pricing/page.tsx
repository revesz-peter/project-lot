import { Marketplace } from "@/components/marketplace"
import { cookies } from "next/headers"
import { pageTitle } from "@/lib/page-title"
import { shared } from "@/lib/share"

export async function generateMetadata() {
  const en = (await cookies()).get("lot-lang")?.value === "en"
  const title = pageTitle(new URLSearchParams(), en, undefined, true)
  return { title, openGraph: { ...shared, title } }
}
export default function PricingPage() {
  return <Marketplace pricing />
}
