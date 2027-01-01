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
import "./public-pages.css"
import { identity, readAccount } from "@/lib/account-db"
import { AccountProvider } from "@/lib/account-store"
import { cookies } from "next/headers"
import { shared } from "@/lib/share"
import { robots, site } from "@/lib/seo"
import { LanguageProvider } from "@/components/language"

export async function generateMetadata() {
  const en = (await cookies()).get("lot-lang")?.value === "en"
  return {
    title: en
      ? "Flats and houses for sale and rent · ingatlan1"
      : "Eladó és kiadó lakások, házak · ingatlan1",
    description: en
      ? "Flats and houses for sale and rent in Hungary, with district prices. Search and list your home for free."
      : "Eladó és kiadó lakások, házak és albérletek Budapesten és országszerte, kerületi árakkal. Keress ingyen, és hirdess díjmentesen.",
    metadataBase: new URL(site),
    openGraph: shared,
    twitter: { card: "summary_large_image" },
    robots: robots(false),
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
