import { Marketplace } from "@/components/marketplace"
import { cookies } from "next/headers"

export async function generateMetadata() {
  const en = (await cookies()).get("lot-lang")?.value === "en"
  return { title: en ? "Pricing · ingatlan1" : "Árak · ingatlan1" }
}
export default function PricingPage() {
  return <Marketplace pricing />
}
