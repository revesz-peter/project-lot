import { useCopy } from "./language"
import { demand, type Ad } from "@/lib/seller"
import { price } from "@/lib/homes"

// Simulated opt-in segment of the same model used by the dashboard and Lea.
export function DemandPreview({
  ad,
  trial = +ad.cost,
  draft = false,
}: {
  ad: Ad
  trial?: number
  draft?: boolean
}) {
  const tr = useCopy()

  const {
    buyers,
    audience,
    current,
    subscribers: reachable,
    competition: competitors,
  } = demand(ad)
  const prices = [0.95, 1, 1.05].map((f) =>
    Math.max(0.1, Math.round(trial * f * 10) / 10)
  )
  return (
    <section className={"match-demand " + (draft ? "" : "sales-panel")}>
      <h2>{tr("Ki keres ilyen otthont?")}</h2>
      <p>
        {[ad.city, ad.area, tr(ad.kind), ad.size + " m²"]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <div className="sales-counts">
        <div>
          <strong>{buyers(trial)}</strong>
          {tr("Egyező keresés")}
        </div>
        <div>
          <strong>{reachable(trial)}</strong>
          {tr("Értesítést kér")}
        </div>
        <div>
          <strong>{competitors(trial)}</strong>
          {tr("Hasonló hirdetés")}
        </div>
      </div>
      <div className="demand-bars">
        {prices.map((p, i) => (
          <div key={i} data-trial={i === 1}>
            <span>{price(p)}</span>
            <i>
              <span style={{ width: (buyers(p) / audience) * 100 + "%" }} />
            </i>
            <b>
              {buyers(p)} {tr("vevő")}
            </b>
          </div>
        ))}
      </div>
      <p>
        {trial !== +ad.cost &&
          tr("Árpróba · ") +
            price(trial) +
            " · " +
            (buyers(trial) >= current ? "+" : "−") +
            Math.abs(buyers(trial) - current) +
            " " +
            tr("vevő") +
            ". "}
        {tr(
          "Becsült, névtelen közönség mintaadatokból. A keresés nem jelent vételi ajánlatot.",
          "An estimated, anonymous audience from sample data. A search is not an offer."
        )}
      </p>
      {!draft && (
        <p>
          {tr(
            "A saját, közzétett hirdetésednél a valódi keresőket látod, és el is küldheted nekik. Ingyenes.",
            "For your own published listing you see real searches and can send it to them for free."
          )}
        </p>
      )}
    </section>
  )
}
