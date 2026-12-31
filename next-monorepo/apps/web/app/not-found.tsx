"use client"

import Link from "next/link"
import { Logo } from "@/components/brand"
import { useCopy } from "@/components/language"

export default function NotFound() {
  const tr = useCopy()
  return (
    <main className="page-missing">
      <Link href="/" aria-label={tr("ingatlan1 főoldal", "ingatlan1 home")}>
        <Logo />
      </Link>
      <h1>{tr("Ez az oldal nem található", "This page can’t be found")}</h1>
      <p>
        {tr(
          "Lehet, hogy elírás van a linkben, vagy az oldal már nem elérhető.",
          "The link may be mistyped, or the page is no longer available."
        )}
      </p>
      <Link className="page-missing-action" href="/?view=kereses&all=1">
        {tr("Hirdetések böngészése", "Browse homes")}
      </Link>
    </main>
  )
}
