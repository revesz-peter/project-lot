import { useState } from "react"
import { BadgeCheck, Check, ArrowRight, Plus, Users } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { money } from "@/lib/homes"
import {
  activeCampaign,
  offers,
  plans,
  credits,
  title,
  summary,
  demand,
  type Ad,
} from "@/lib/seller"
import { Thumb } from "./seller-editor"

export function Promote({
  ad,
  now,
  save,
  remaining,
}: {
  ad: Ad
  now: number
  remaining: number
  save: (ad: Ad) => void
}) {
  const [picked, pick] = useState(0)
  const [channel, view] = useState(0)
  const [review, confirm] = useState(false)
  const campaign = activeCampaign(ad, now)
  const offer = offers[campaign?.offer ?? picked]!
  const credit = picked === 0 && remaining > 0
  if (ad.paused)
    return (
      <section className="sales-panel">
        <h2>Szünetelő hirdetés</h2>
        <p>A kiemeléshez előbb indítsd újra a hirdetést.</p>
        <button className="chip" onClick={() => save({ ...ad, paused: false })}>
          Újraindítás
        </button>
      </section>
    )
  return (
    <div className="sales-flow">
      {campaign ? (
        <section className="sales-callout">
          <h2>Aktív kiemelés</h2>
          <p>
            {offer.name} · Lejárat{" "}
            {new Date(campaign.end).toLocaleDateString("hu-HU")} ·{" "}
            {campaign.credit ? "Csomagból felhasználva" : money(offer.fee)}
          </p>
          <p>{campaign.channels.join(" · ")}</p>
        </section>
      ) : (
        <>
          <div>
            <h2>Hol jelenjen meg a hirdetésed?</h2>
            <p className="note">
              Csak a vevő feltételeinek megfelelő otthonokat emeljük ki. Lea
              értékelése független a kiemeléstől.
            </p>
          </div>
          <div className="sales-packages">
            {offers.map((o, i) => (
              <button
                key={o.name}
                className="sales-panel"
                aria-pressed={i === picked}
                onClick={() => {
                  pick(i)
                  view(0)
                  confirm(false)
                }}
              >
                <span>
                  {o.name}
                  {picked === i && <Check size={17} />}
                </span>
                <strong>{money(o.fee)}</strong> / {o.days} nap
                <p>{o.description}</p>
              </button>
            ))}
          </div>
        </>
      )}
      <section className="sales-panel">
        <div className="sales-line">
          <h2>Megjelenési előnézet</h2>
          <div className="sales-buttons">
            {offer.channels.map((name, i) => (
              <button
                key={name}
                className="chip"
                aria-pressed={i === channel}
                onClick={() => view(i)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="sales-preview">
          <p>
            {
              [
                "A keresésedhez illő ingatlanok",
                "Neked ajánljuk",
                "Új találatok a mentett keresésedhez",
              ][channel]
            }
          </p>
          <div className="sales-property">
            <Thumb ad={ad} />
            <div>
              <small>Szponzorált</small>
              <h3>{title(ad)}</h3>
              <p>{summary(ad)}</p>
            </div>
          </div>
        </div>
        <p>
          {demand(ad).current} aktív kereső feltételeibe fér bele a hirdetés. A
          megjelenések száma nem garantált.
        </p>
      </section>
      {campaign ? (
        <div className="sales-line">
          <p className="note">Nincs automatikus megújítás.</p>
          <button
            className="chip"
            onClick={() => {
              if (review) {
                save({ ...ad, campaign: undefined })
                confirm(false)
                view(0)
              } else confirm(true)
            }}
          >
            {review ? "Leállítás megerősítése" : "Kiemelés leállítása"}
          </button>
        </div>
      ) : (
        <div className="sales-line">
          <div>
            <h3>
              {offer.name} · {credit ? "0 Ft" : money(offer.fee)}
            </h3>
            <p className="note">
              {credit
                ? "1 kiemelés a csomagodból. Még " + remaining + " elérhető."
                : offer.days + " nap, egyszeri díj."}{" "}
              A demóban nincs fizetés.
            </p>
          </div>
          <Button
            className="action"
            onClick={() => {
              if (review) {
                save({
                  ...ad,
                  campaign: {
                    credit,
                    offer: picked,
                    end: Date.now() + offer.days * 86400000,
                    channels: offer.channels,
                  },
                })
                confirm(false)
              } else confirm(true)
            }}
          >
            {review ? "Aktiválás a demóban" : "Kiemelés indítása"}
            <ArrowRight />
          </Button>
        </div>
      )}
    </div>
  )
}

export type Office = {
  balance?: number
  plan: number
  sync: string
  members: string[]
  requested?: boolean
}
export function Plans({
  office,
  update,
  importDemo,
  imported,
}: {
  office: Office
  update: (value: Office) => void
  importDemo: () => void
  imported: boolean
}) {
  const [chosen, pick] = useState(office.plan)
  const plan = plans[chosen]!
  const active = plans[office.plan]!
  return (
    <div className="sales-flow">
      <div className="sales-line">
        <h2>Eladói csomagok</h2>
        <span className="inline">
          <BadgeCheck /> Jelenlegi csomag · {active.name}
          {!!office.balance && " · " + office.balance + " kiemelés"}
        </span>
      </div>
      <p className="note">
        Minden elemzést kipróbálhatsz az ingyenes demóban. A csomagváltás nem
        jár fizetéssel.
      </p>
      <div className="sales-switch plan-switch">
        {["Magánhirdetőknek", "Ingatlanirodáknak"].map((name, i) => (
          <button
            key={name}
            aria-pressed={Boolean(plan.limit) === Boolean(i)}
            onClick={() =>
              pick(
                Boolean(active.limit) === Boolean(i) ? office.plan : i ? 2 : 0
              )
            }
          >
            {name}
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
                onClick={() => pick(i)}
              >
                <span>
                  {p.name}
                  {chosen === i && <Check size={18} />}
                </span>
                <strong>{p.limit < 0 ? "Egyedi ár" : money(p.fee)}</strong>
                {p.fee > 0 && " / hó"}
                <p>
                  {p.limit > 0 ? p.limit + " aktív hirdetés" : " "}
                  {p.limit > 0 && <br />}
                  {p.info}
                </p>
              </button>
            )
        )}
      </div>
      <div className="sales-line">
        <p className="note">
          {plan.name} ·{" "}
          {plan.limit < 0 ? "Egyedi ajánlat" : money(plan.fee) + " havonta"}
        </p>
        <Button
          className="action"
          disabled={
            chosen === office.plan || (plan.limit < 0 && office.requested)
          }
          onClick={() =>
            update(
              plan.limit < 0
                ? { ...office, requested: true }
                : { ...office, plan: chosen, balance: credits[chosen] ?? 0 }
            )
          }
        >
          {plan.limit < 0
            ? office.requested
              ? "Ajánlatkérés mentve"
              : "Ajánlatkérés a demóban"
            : chosen === office.plan
              ? "Aktív csomag"
              : "Váltás erre a csomagra"}
        </Button>
      </div>
      {!!plan.limit && (
        <details className="sales-panel sales-form agency-tools">
          <summary>Hirdetések importálása és csapatkezelés</summary>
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
                  ? "Mintahirdetés szinkronizálva"
                  : office.sync + " mintahirdetés importálása"}
              </button>
            </div>
            <h3 className="inline">
              <Users /> Csapat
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
                  Eltávolítás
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
                Csapattag neve
                <input
                  name="member"
                  required
                  maxLength={60}
                  placeholder="Teszt Elek"
                />
              </label>
              <button className="chip">
                <Plus /> Hozzáadás
              </button>
            </form>
          </div>
        </details>
      )}
    </div>
  )
}
