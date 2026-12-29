import { useCopy } from "./language"
import { useState } from "react"
import { BellRing, Check } from "lucide-react"
import { demand, title, type Ad } from "@/lib/seller"
import { price, money } from "@/lib/homes"
import { useStored } from "@/lib/account-store"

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
  const [campaign, store] = useStored<{
    cost: string
    soon: boolean
    reach: number
  } | null>("reach:" + ad.id, null)
  const [review, toggle] = useState(false)
  const prices = [0.95, 1, 1.05].map((f) =>
    Math.max(0.1, Math.round(trial * f * 10) / 10)
  )
  const active =
    campaign && campaign.soon === !!ad.soon && campaign.cost === ad.cost
  const eligible = reachable(+ad.cost)
  return (
    <section className={"match-demand " + (draft ? "" : "sales-panel")}>
      <h2>{tr("Ki keres ilyen otthont?")}</h2>
      <p>
        {[ad.city, ad.area, ad.kind, ad.size + " m²"]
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
        {trial !== +ad.cost
          ? tr("Árpróba · ") +
            price(trial) +
            " áron " +
            Math.abs(buyers(trial) - current) +
            " fővel " +
            (buyers(trial) >= current ? "több" : "kevesebb") +
            " vevő keretébe férne bele. "
          : ""}
        Becsült, névtelen közönség · mintaadatok. A keresés nem jelent vételi
        ajánlatot.
      </p>
      {!draft && trial !== +ad.cost && (
        <small>
          Az értesítés az aktuális, {price(+ad.cost)} összegű irányárra
          vonatkozik.
        </small>
      )}
      {!draft && (
        <div className="reach-actions">
          {ad.paused ? (
            <p>Az értesítés szünetel, amíg a hirdetés inaktív.</p>
          ) : active ? (
            <>
              <p role="status">
                <Check size={16} /> Értesítés beállítva · {campaign.reach} vevő
                · demó
              </p>
              <button
                type="button"
                className="chip"
                onClick={() => store(null)}
              >
                {tr("Visszavonás")}
              </button>
            </>
          ) : review ? (
            <>
              <div className="reach-mail">
                <small>
                  Levélelőnézet · {eligible} egyező, feliratkozott vevő
                </small>
                <h3>
                  {ad.soon
                    ? tr("Hamarosan eladó")
                    : tr("A keresésedhez illő ajánlat")}{" "}
                  · {title(ad)}
                </h3>
                <span>
                  {price(+ad.cost)} · {ad.size} m² · {ad.rooms} {tr("szoba")}
                </span>
                <p>{ad.description.slice(0, 170)}</p>
              </div>
              <div className="sales-buttons">
                <button
                  type="button"
                  className="chip"
                  onClick={() => toggle(false)}
                >
                  {tr("Mégse")}
                </button>
                <button
                  type="button"
                  className="chip sales-boost"
                  onClick={() => {
                    if (
                      store({ cost: ad.cost, soon: !!ad.soon, reach: eligible })
                    )
                      toggle(false)
                  }}
                >
                  {tr("Aktiválás ·")} {money(2990)}
                </button>
              </div>
              <small>
                Egyszeri mintadíj az eladónak. Nincs terhelés vagy levélküldés.
              </small>
            </>
          ) : (
            <button
              type="button"
              className="chip sales-boost"
              disabled={!eligible}
              onClick={() => toggle(true)}
            >
              <BellRing size={16} />
              {tr("Vevők értesítése ·")} {eligible} fő
            </button>
          )}
        </div>
      )}
    </section>
  )
}
