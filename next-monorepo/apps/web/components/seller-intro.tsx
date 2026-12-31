"use client"

import { useState } from "react"
import { ArrowRight } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { useCopy } from "./language"
import { DealSwitch } from "./lease"
import { FeatureGallery } from "./pricing-features"
import { homeValue } from "@/lib/home-value"
import { amount, money } from "@/lib/homes"
import { defaultLease } from "@/lib/rentals"
import { districtNames } from "@/lib/search"
import { sellerAmount } from "@/lib/seller-answer"
import { blank, type Ad } from "@/lib/seller"

// First screen for guests without their own listing. The sample workspace
// stays one click away.
export function SellerIntro({
  start,
  example,
}: {
  start: (draft?: Ad) => void
  example: () => void
}) {
  const tr = useCopy()
  const en = tr("hu", "en") === "en"
  const [rent, setRent] = useState(false)
  const [district, setDistrict] = useState("XI.")
  const [size, setSize] = useState("")
  const ad: Ad = {
    ...blank,
    city: "Budapest",
    size,
    ...(rent ? { lease: { ...defaultLease, district } } : { district }),
  }
  const valid = +size >= 10 && +size <= 1000
  const value = valid ? homeValue(ad) : undefined
  return (
    <main className="shell seller-intro">
      <div className="intro-top">
        <header>
          <h1>
            {rent
              ? tr("Mennyiért adhatod ki?", "What could the rent be?")
              : tr(
                  "Mennyit érhet az otthonod?",
                  "What could your home be worth?"
                )}
          </h1>
          <p>
            {tr(
              "Nézd meg a becslést, aztán hirdess díjmentesen. Közzététel után azt is látod, hányan keresnek ilyen otthont.",
              "Check the estimate, then list your home for free. Once published, you also see how many people want a home like yours."
            )}
          </p>
          <div className="intro-actions">
            <Button
              className="action"
              onClick={() => start(valid ? ad : undefined)}
            >
              {tr("Hirdetésfeladás", "List my home")} <ArrowRight />
            </Button>
            <button className="chip" type="button" onClick={example}>
              {tr("Mintahirdetés megnyitása", "Open a sample listing")}
            </button>
          </div>
        </header>
        <section
          className="intro-value"
          aria-label={tr("Becslés budapesti lakásra", "Budapest flat estimate")}
        >
          <DealSwitch rent={rent} change={setRent} />
          <div className="intro-fields">
            <label>
              {tr("Budapesti kerület", "Budapest district")}
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              >
                {districtNames.map((name) => (
                  <option key={name} value={name.split(" ")[0]}>
                    {tr(name)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tr("Alapterület (m²)", "Floor area (m²)")}
              <input
                type="number"
                inputMode="numeric"
                min={10}
                max={1000}
                placeholder="62"
                value={size}
                onChange={(e) => setSize(e.target.value)}
              />
            </label>
          </div>
          <div className="intro-result" aria-live="polite">
            {value ? (
              <>
                <strong>{sellerAmount(value.amount, rent, en)}</strong>
                <span>
                  {money(Math.round(value.meter))}/m² · {amount(value.listings)}{" "}
                  {tr("lakáshirdetés alapján", "flat listings")}
                </span>
              </>
            ) : (
              <span>
                {size && !valid
                  ? tr(
                      "10 és 1000 m² közötti méretet adj meg.",
                      "Enter a size between 10 and 1,000 m²."
                    )
                  : tr(
                      "Írd be, hány négyzetméteres a lakás.",
                      "Enter the size of your flat."
                    )}
              </span>
            )}
          </div>
          <small>
            {tr(
              "Becslés budapesti lakásokra, a kerületi medián hirdetési árakból, 2026. december. Az állapotot és az utcát nem veszi figyelembe. Nem értékbecslés.",
              "For Budapest flats, from district median listing prices, December 2026. It ignores condition and street, and is not a professional valuation."
            )}
          </small>
        </section>
      </div>
      <section className="intro-features">
        <div>
          <h2>
            {tr(
              "Így találsz vevőt vagy bérlőt",
              "How you find a buyer or tenant"
            )}
          </h2>
          <span>{tr("Mintaadatok", "Sample data")}</span>
        </div>
        <FeatureGallery group="intro" tones={["peach", "mint", "lilac"]} />
      </section>
    </main>
  )
}
