import { useCopy } from "./language"
import { sellerAmount } from "@/lib/seller-answer"
import { homeValue } from "@/lib/home-value"
import { amount, money } from "@/lib/homes"
import type { Ad } from "@/lib/seller"

export function HomeValue({ ad }: { ad: Ad }) {
  const tr = useCopy()
  const en = tr("hu", "en") === "en"
  const rent = !!ad.lease
  const value = homeValue(ad)
  return (
    <section className="sales-panel">
      <h2>
        {rent
          ? tr("Mennyiért adhatod ki?", "What could the rent be?")
          : tr("Mennyit érhet az otthonod?", "What could your home be worth?")}
      </h2>
      {value ? (
        <>
          <div className="reach-figure">
            <strong>{sellerAmount(value.amount, rent, en)}</strong>
            <span>
              {tr("becslés a kerületi ", "estimate from district ")}
              {rent
                ? tr("bérleti díjakból", "asking rents")
                : tr("irányárakból", "asking prices")}
            </span>
          </div>
          <p>
            {value.area} · {money(Math.round(value.meter))}/m² ·{" "}
            {amount(value.listings)} {tr("lakáshirdetés", "flat listings")}
          </p>
          <p className="note">
            {tr(
              "A kerületi medián és az alapterület szorzata, 2026. decemberi hirdetések alapján. Az állapotot, az emeletet és az utcát nem veszi figyelembe. Nem értékbecslés.",
              "District median multiplied by floor area, from December 2026 listings. It ignores condition, floor and street, and is not a professional valuation."
            )}
          </p>
        </>
      ) : (
        <p>
          {tr(
            "Egyelőre budapesti lakásokra tudunk becslést adni. Add meg a kerületet és az alapterületet.",
            "Estimates cover Budapest flats for now. Add the district and floor area."
          )}
        </p>
      )}
    </section>
  )
}
