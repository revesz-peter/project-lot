import { GeistSans } from "geist/font/sans"
import "@workspace/ui/globals.css"
import "./market.css"
import "./workspace.css"
import "./seller.css"
import "./tiles.css"
import "./calendar.css"
import "./areas.css"
import "./explore.css"
import "./rentals.css"
import "./launch.css"
import "./access.css"
import "./workflow.css"
import { identity, readAccount } from "@/lib/account-db"
import { AccountProvider } from "@/lib/account-store"
import { cookies } from "next/headers"
import { LanguageProvider } from "@/components/language"

export async function generateMetadata() {
  const en = (await cookies()).get("lot-lang")?.value === "en"
  return {
    title: en
      ? "Homes for sale and rent · ingatlan1"
      : "ingatlan1 – Eladó és kiadó otthonok",
    description: en
      ? "Search for homes for sale and rent in your own words."
      : "Keress eladó és kiadó lakásokat és házakat a saját szavaiddal.",
    robots: { index: false, follow: false },
  }
}
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await identity()
  const items = user ? await readAccount(user) : []
  const lang = (await cookies()).get("lot-lang")?.value === "en" ? "en" : "hu"
  return (
    <html lang={lang} className={GeistSans.className}>
      <body className="antialiased">
        <LanguageProvider initial={lang}>
          <AccountProvider initial={{ user, items }}>
            {children}
          </AccountProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
