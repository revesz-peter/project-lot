import { useCopy } from "./language"
import { useState } from "react"
import { BadgeCheck, Check, Plus, Users } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { money } from "@/lib/homes"
import { asking, plans, title, type Ad } from "@/lib/seller"

export type Office = {
  plan: number
  sync: string
  members: string[]
  requested?: boolean
}
export function Plans({
  initialPlan,
  office,
  ads,
  update,
  importDemo,
  imported,
}: {
  initialPlan: number
  office: Office
  ads: Ad[]
  update: (value: Office) => void
  importDemo: () => void
  imported: boolean
}) {
  const tr = useCopy()

  const [chosen, pick] = useState(initialPlan)
  const [home, select] = useState(
    (ads.find((a) => a.seed === undefined) ?? ads[0])?.id
  )
  const plan = plans[chosen]!
  // Vevőradar cannot be bought yet. Accounts that tried the old Pro demo are on Basic.
  const current = office.plan === 1 ? 0 : office.plan
  const active = plans[current]!
  const upcoming = chosen === 1
  const descriptions = [
    "Free listings, basic statistics and Lea’s suggestions.",
    "Higher placement, matching buyers and discreet sale.",
    "Detailed statistics, XML sync, shared enquiries and two highlighted listings.",
    "Team management, API access and six highlighted listings.",
    "Agency reports and fifteen highlighted listings.",
    "Custom integrations, multiple offices and tailored limits.",
  ]
  return (
    <div className="sales-flow">
      <div className="sales-line">
        <h2>{tr("Eladói csomagok")}</h2>
        <span className="inline">
          <BadgeCheck /> {tr("Jelenlegi csomag ·")} {tr(active.name)}
        </span>
      </div>
      <p className="note">
        {tr(
          "Hirdetni és a keresletet megnézni ingyenes. A Vevőradar hamarosan érkezik. Az irodai csomagok kipróbálása díjmentes.",
          "Listing and checking demand are free. Buyer Radar is coming soon. Trying the agency plans costs nothing."
        )}
      </p>
      <div className="sales-switch plan-switch">
        {["Magánhirdetőknek", "Ingatlanirodáknak"].map((name, i) => (
          <button
            key={name}
            aria-pressed={Boolean(plan.limit) === Boolean(i)}
            onClick={() =>
              pick(Boolean(active.limit) === Boolean(i) ? current : i ? 2 : 0)
            }
          >
            {tr(name)}
          </button>
        ))}
      </div>
      <div className="sales-packages plan-options">
        {plans.map(
          (p, i) =>
            Boolean(p.limit) === Boolean(plan.limit) && (
              <button
                className="sales-panel"
                aria-pressed={chosen === i}
                key={p.name}
                data-plan={p.name}
                onClick={() => pick(i)}
              >
                <span>
                  {tr(p.name)}
                  {chosen === i && <Check size={18} />}
                </span>
                <strong>{p.limit < 0 ? tr("Egyedi ár") : money(p.fee)}</strong>
                {p.fee > 0 &&
                  (i === 1
                    ? tr(" / otthon, 30 nap", " / home, 30 days")
                    : tr(" / hó"))}
                <p>
                  {p.limit > 0 ? p.limit + tr(" aktív hirdetés") : " "}
                  {p.limit > 0 && <br />}
                  {tr(p.info, descriptions[i])}
                </p>
              </button>
            )
        )}
      </div>
      {upcoming && ads.length > 0 && (
        <label className="radar-home">
          {tr("Melyik otthonodra kéred?", "Which home is it for?")}
          <select value={home} onChange={(e) => select(e.target.value)}>
            {ads.map((a) => (
              <option key={a.id} value={a.id}>
                {title(a)} · {tr(asking(a))}
                {a.seed !== undefined && " · " + tr("Mintahirdetés", "Sample")}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="sales-line">
        <p className="note">
          {tr(plan.name)} ·{" "}
          {plan.limit < 0
            ? tr("Egyedi ajánlat")
            : money(plan.fee) +
              (upcoming
                ? tr(" egyszer, 30 napra", " once, for 30 days")
                : tr(" havonta"))}
        </p>
        <Button
          className="action"
          disabled={
            upcoming ||
            chosen === current ||
            (plan.limit < 0 && office.requested)
          }
          onClick={() =>
            update(
              plan.limit < 0
                ? { ...office, requested: true }
                : { ...office, plan: chosen }
            )
          }
        >
          {upcoming
            ? tr("Hamarosan")
            : plan.limit < 0
              ? office.requested
                ? tr("Ajánlatkérés mentve")
                : tr("Ajánlatkérés a demóban")
              : chosen === current
                ? tr("Aktív csomag")
                : tr("Váltás erre a csomagra")}
        </Button>
      </div>
      {!!plan.limit && (
        <details className="sales-panel sales-form agency-tools">
          <summary>
            {tr(
              "Hirdetések importálása és csapatkezelés",
              "Import listings and manage your team"
            )}
          </summary>
          <div className="sales-flow">
            <p>
              Kipróbálhatod a hirdetések átvételét a mintarendszerből. Külső
              kapcsolat és e-mail-küldés nélkül.
            </p>
            <div className="sales-line">
              <div className="sales-buttons">
                {["XML", "API"].map((s) => (
                  <button
                    key={s}
                    className="chip"
                    aria-pressed={office.sync === s}
                    onClick={() => update({ ...office, sync: s })}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <button className="chip" disabled={imported} onClick={importDemo}>
                {imported
                  ? tr("Mintahirdetés szinkronizálva")
                  : office.sync + tr(" mintahirdetés importálása")}
              </button>
            </div>
            <h3 className="inline">
              <Users /> {tr("Csapat")}
            </h3>
            {office.members.map((m) => (
              <div key={m} className="sales-line">
                <p>{m}</p>
                <button
                  onClick={() =>
                    update({
                      ...office,
                      members: office.members.filter((v) => v !== m),
                    })
                  }
                >
                  {tr("Eltávolítás")}
                </button>
              </div>
            ))}
            <form
              className="sales-line"
              onSubmit={(e) => {
                e.preventDefault()
                const m = String(
                  new FormData(e.currentTarget).get("member")
                ).trim()
                if (m && !office.members.includes(m))
                  update({ ...office, members: [...office.members, m] })
                e.currentTarget.reset()
              }}
            >
              <label>
                {tr("Csapattag neve")}
                <input
                  name="member"
                  required
                  maxLength={60}
                  placeholder="Teszt Elek"
                />
              </label>
              <button className="chip">
                <Plus /> {tr("Hozzáadás")}
              </button>
            </form>
          </div>
        </details>
      )}
    </div>
  )
}
