import { GeistSans } from "geist/font/sans"
import "@workspace/ui/globals.css"
import "./market.css"
import "./workspace.css"
import "./seller.css"
import "./tiles.css"
import "./calendar.css"
import "./areas.css"

export const metadata = {
  title: "ingatlan1 – Eladó otthonok",
  description: "Keress eladó lakásokat és házakat a saját szavaiddal.",
  robots: { index: false, follow: false },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="hu" className={GeistSans.className}>
      <body className="antialiased">{children}</body>
    </html>
  )
}
