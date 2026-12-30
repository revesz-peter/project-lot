import { useCopy } from "./language"
import { useState } from "react"
import { Calculator } from "lucide-react"
import { rentAmount, money, type Home } from "@/lib/homes"

function payment(principal: number, percent: number, years: number) {
  const rate = percent / 1200
  return Math.round(
    rate
      ? (principal * rate) / (1 - (1 + rate) ** (-years * 12))
      : principal / (years * 12)
  )
}
const defaults = (h: Home) => ({
  rent: h.lease ? rentAmount(h) : 0,
  depositMonths: h.lease?.deposit ?? 0,
  utilities: h.utilities,
  common: h.common,
  parking: 0,
  commute: 12000,
  renovation: 0,
})
export function MonthlyComparison({ a, b }: { a: Home; b: Home }) {
  const tr = useCopy()

  const [deposit, setDeposit] = useState(25)
  const [rate, setRate] = useState(6)
  const [years, setYears] = useState(20)
  const [costs, change] = useState<Record<string, ReturnType<typeof defaults>>>(
    {}
  )
  const homes = [a, b]
  const rent = !!a.lease
  function field(
    name: string,
    n: number,
    update: (value: number) => void,
    max: number,
    min = 0
  ) {
    return (
      <label className="mini-field" key={name}>
        {tr(name)}
        <input
          type="number"
          step="any"
          min={min}
          max={max}
          value={n || ""}
          placeholder="0"
          onChange={(e) =>
            update(Math.max(min, Math.min(max, Number(e.target.value))))
          }
        />
      </label>
    )
  }
  const totals = homes.map((h) => {
    const mortgage = h.lease
      ? 0
      : payment(h.price * 1e6 * (1 - deposit / 100), rate, years)
    const {
      rent: baseRent,
      depositMonths,
      renovation,
      parking,
      commute,
      utilities,
      common,
    } = costs[h.id] ?? defaults(h)
    const reserve = Math.round((renovation * 1e6) / 60)
    return {
      mortgage,
      reserve,
      monthly: utilities + common,
      upfront: baseRent * (1 + depositMonths),
      total:
        baseRent + mortgage + utilities + common + parking + commute + reserve,
    }
  })
  const delta = totals[0]!.total - totals[1]!.total
  return (
    <details className="disclose finance">
      <summary>
        <Calculator size={17} />
        {tr("Teljes havi költség")}
      </summary>
      {!rent && (
        <div className="cost-inputs">
          {field("Önerő (%)", deposit, setDeposit, 100)}
          {field("Éves kamat (%)", rate, setRate, 50)}
          {field("Futamidő (év)", years, setYears, 50, 1)}
        </div>
      )}
      <div className="duo">
        {homes.map((h, i) => {
          const data = costs[h.id] ?? defaults(h)
          const total = totals[i]!
          const edit = (key: keyof typeof data) => (n: number) =>
            change({ ...costs, [h.id]: { ...data, [key]: n } })
          return (
            <section key={h.id}>
              <strong>{h.area || h.city}</strong>
              {h.custom && !rent && (
                <p className="note">
                  {tr(
                    "A rezsi és a közös költség nincs megadva. Adj meg becslést.",
                    "Utilities and building charges are unknown. Enter estimates below."
                  )}
                </p>
              )}
              {rent ? (
                <>
                  {field("Lakbér (Ft/hó)", data.rent, edit("rent"), 100000000)}
                  {field(
                    "Kaució (hó)",
                    data.depositMonths,
                    edit("depositMonths"),
                    24
                  )}
                  <span>
                    {tr("Első lakbér és kaució ·")} {money(total.upfront)}
                  </span>
                </>
              ) : (
                <span>
                  {tr("Önerő ·")} {money((h.price * 1e6 * deposit) / 100)}
                </span>
              )}
              {field(
                "Rezsi (Ft/hó)",
                data.utilities,
                edit("utilities"),
                1000000
              )}
              {field(
                "Közös költség (Ft/hó)",
                data.common,
                edit("common"),
                1000000
              )}
              {field(
                "Parkolás (Ft/hó)",
                data.parking,
                edit("parking"),
                1000000
              )}
              {field("Utazás (Ft/hó)", data.commute, edit("commute"), 1000000)}
              {!rent && (
                <>
                  {field(
                    "Felújítás (M Ft)",
                    data.renovation,
                    edit("renovation"),
                    500
                  )}
                  <span>
                    {tr("Törlesztő ·")} {money(total.mortgage)}
                  </span>
                </>
              )}
              <span>
                {tr("Rezsi és közös költség ·")} {money(total.monthly)}
              </span>
              {!rent && (
                <span>
                  {tr("Felújítás ·")} {money(total.reserve)}
                </span>
              )}
              <b>
                {money(total.total)}
                {tr("/hó")}
              </b>
            </section>
          )
        })}
      </div>
      <p role="status">
        {delta
          ? homes[delta < 0 ? 0 : 1]!.area +
            tr(" havi költsége ") +
            money(Math.abs(delta)) +
            tr("-tal kevesebb.")
          : tr("A két összeg azonos.")}
      </p>
      <small>
        {rent ? (
          tr(
            "A havi becslés a lakbért, rezsit, közös költséget, parkolást és utazást tartalmazza. A kaució egyszeri tétel.",
            "Monthly costs include rent, utilities, building charges, parking and travel. The deposit is a one-off payment."
          )
        ) : (
          <>
            {tr(
              "Szemléltető számítás fix kamatú, egyenlő havi törlesztéssel. A felújítást 60 hónapra osztjuk. Az induló díjak, illeték és biztosítás nincsenek benne.",
              "Estimates use fixed-rate monthly payments and spread renovation costs over 60 months. Upfront fees, taxes and insurance are excluded."
            )}
          </>
        )}
      </small>
    </details>
  )
}
