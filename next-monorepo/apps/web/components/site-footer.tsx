"use client"

import { useCopy } from "./language"

const district = (roman: string) =>
  "budapest-" + roman.toLowerCase() + "-kerulet"
const popular = ["V", "VI", "VII", "VIII", "IX", "XI", "XIII", "XIV"]

// Real links, so people and search engines can reach every area page.
export function SiteFooter() {
  const tr = useCopy()
  const row = (title: string, base: string) => (
    <div>
      <strong>{title}</strong>
      <a href={base + "budapest"}>Budapest</a>
      {popular.map((d) => (
        <a key={d} href={base + district(d)}>
          {d}. {tr("kerület", "district")}
        </a>
      ))}
      <a href={base + "budapest#kornyekek"}>
        {tr("Minden kerület és vármegye", "All districts and counties")}
      </a>
    </div>
  )
  return (
    <footer className="shell">
      <nav className="area-links" aria-label={tr("Környékek", "Areas")}>
        {row(tr("Eladó lakások", "Flats for sale"), "/elado-lakas/")}
        {row(tr("Kiadó lakások", "Flats for rent"), "/kiado-lakas/")}
      </nav>
      {tr(
        "ingatlan1 · A mintahirdetések bemutató célúak.",
        "ingatlan1 · Sample listings are for demonstration only."
      )}
    </footer>
  )
}
