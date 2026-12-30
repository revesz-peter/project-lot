"use client"
import { useState, useRef } from "react"
import { Button } from "@workspace/ui/components/button"
import { ArrowLeft, ArrowRight, Check } from "lucide-react"
import { AccountWelcome } from "./account-features"
import { useCopy } from "./language"
import { useAccount } from "@/lib/account-store"
import { kinds, type Filters } from "@/lib/search"
import { priorities } from "@/lib/lea"

import { rentUrl, type RentSearch } from "@/lib/rentals"
import { searchUrl } from "@/lib/search"
import type { BuyerProfile } from "./profile"
type Intent = "buy" | "rent" | "sell" | "let"
export type Preferences = {
  name: string
  intent: Intent
  place: string
  kind: NonNullable<Filters["kind"]>
  budget: number | null
  rooms: number | null
  time: string
  consent: boolean
  contact?: boolean
}
export function Join({
  initial,
  profile: priorProfile,
  seller,
  renting,
  filters,
  finish,
  back,
}: {
  initial?: Preferences
  profile: BuyerProfile | null
  seller: boolean
  renting: boolean
  filters: RentSearch & Filters
  finish: (destination: string) => void
  back: () => void
}) {
  const t = useCopy()
  const store = useAccount()
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState(1)
  const panel = useRef<HTMLFormElement>(null)
  function changeStep(next: number) {
    warn("")
    setStep(next)
    requestAnimationFrame(() => {
      panel.current?.querySelector("h1")?.focus({ preventScroll: true })
      if ((panel.current?.getBoundingClientRect().top ?? 100) < 80)
        window.scrollTo(0, 0)
    })
  }
  const [name, rename] = useState(
    priorProfile?.name ??
      initial?.name ??
      (store.user?.verified ? (store.user.name.split(" ")[0] ?? "") : "")
  )
  const [intent, choose] = useState<Intent>(
    initial?.intent ?? (seller ? "sell" : renting ? "rent" : "buy")
  )
  const [place, locate] = useState(initial?.place ?? filters.place ?? "")
  const [kind, pick] = useState(initial?.kind ?? filters.kind ?? "Lakás")
  const [budget, amount] = useState(
    String(
      (initial ? initial.budget : renting ? filters.rentMax : filters.max) ?? ""
    )
  )
  const [rooms, size] = useState(
    String((initial ? initial.rooms : filters.rooms) ?? "")
  )
  const [time, when] = useState(initial?.time ?? "later")
  const [consent, agree] = useState(initial?.consent ?? false)
  const [contact, receive] = useState(initial?.contact ?? false)
  const [error, warn] = useState("")
  const owner = intent === "sell" || intent === "let"
  const rent = intent === "rent" || intent === "let"
  const roles = [
    ["buy", t("Vásárolnék", "Buy")],
    ["rent", t("Bérelnék", "Rent")],
    ["sell", t("Eladnék", "Sell")],
    ["let", t("Kiadnék", "Let")],
  ] as const
  const title = [
    t("Fiók létrehozása", "Create an account"),
    t("Miben segíthetünk?", "What are you planning?"),
    owner
      ? t("Az ingatlanod", "Your property")
      : t("Milyen otthont keresel?", "What are you looking for?"),
    t("Mikor tervezed?", "What’s your timeline?"),
  ]
  async function submit() {
    if (busy || !store.user) return
    warn("")
    if (step < 3) {
      changeStep(step + 1)
      return
    }
    const data = {
      intent,
      name: name.trim(),
      place: place.trim(),
      kind,
      budget: budget ? +budget : null,
      rooms: rooms ? +rooms : null,
      time,
      consent: !owner && consent,
      contact: !owner && contact,
    }
    const profile = {
      place: data.place || undefined,
      kind,
      rooms: data.rooms ?? undefined,
    }
    setBusy(true)
    store.set("intent", data)
    const sameSearch =
      initial &&
      ["intent", "place", "kind", "rooms", "budget"].every((field) => {
        const key = field as keyof Preferences
        return data[key] === initial[key]
      })
    if ((owner || sameSearch) && priorProfile)
      store.set("profile", { ...priorProfile, name: data.name })
    else if (!owner)
      store.set("profile", {
        name: data.name,
        filters: {
          ...priorProfile?.filters,
          ...profile,
          max: rent ? undefined : (data.budget ?? undefined),
        },
        priority: priorProfile?.priority ?? priorities[0],
      })
    if (!(await store.flush())) {
      setBusy(false)
      warn(t("Nem sikerült menteni a profilt.", "Could not save your profile."))
      return
    }
    finish(
      owner
        ? "?view=elado" + (rent ? "&tab=create&rent=1" : "")
        : rent
          ? rentUrl({ ...profile, rentMax: data.budget ?? undefined })
          : searchUrl({ ...profile, max: data.budget ?? undefined })
    )
  }
  return (
    <AccountWelcome seller={owner}>
      <div className="join-page">
        <form
          ref={panel}
          key={step}
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <div className="actions">
            <button
              type="button"
              className="inline"
              disabled={busy}
              onClick={() => (step > 1 ? changeStep(step - 1) : back())}
            >
              <ArrowLeft />
              {t("Vissza", "Back")}
            </button>
            <small>
              {t("Lépés", "Step")} {step} / 3
            </small>
          </div>
          <progress
            max={3}
            value={step}
            aria-label={t("Haladás", "Progress")}
          />
          <h1 tabIndex={-1}>{title[step]}</h1>
          {step === 1 && (
            <label>
              {t("Keresztnév", "First name")}
              <input
                id="given-name"
                required
                pattern=".*\S.*"
                maxLength={70}
                value={name}
                onChange={(e) => rename(e.target.value)}
                autoComplete="given-name"
              />
            </label>
          )}
          {step === 1 && (
            <div className="role-grid">
              {roles.map(([key, label]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={intent === key}
                  onClick={() => {
                    if (key !== intent) {
                      choose(key)
                      amount("")
                      agree(false)
                      receive(false)
                    }
                  }}
                >
                  {label}
                  {intent === key && <Check size={16} />}
                </button>
              ))}
            </div>
          )}
          {step === 2 && (
            <>
              <label>
                {t("Település vagy kerület", "City or district")}
                <input
                  required
                  pattern=".*\S.*"
                  maxLength={70}
                  placeholder="Budapest"
                  value={place}
                  onChange={(e) => locate(e.target.value)}
                />
              </label>
              <label>
                {t("Ingatlan típusa", "Property type")}
                <select
                  value={kind}
                  onChange={(e) => pick(e.target.value as typeof kind)}
                >
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {t(k)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {owner
                  ? rent
                    ? t("Lakbér (Ft/hó)", "Rent (Ft/month)")
                    : t("Irányár (M Ft)", "Asking price (M Ft)")
                  : rent
                    ? t("Max. lakbér (Ft/hó)", "Maximum rent (Ft/month)")
                    : t("Max. ár (M Ft)", "Maximum price (M Ft)")}
                <input
                  type="number"
                  step={rent ? 1 : 0.1}
                  min={rent ? 1 : 0.1}
                  max={rent ? 100000000 : 99999}
                  placeholder={t("Nem kötelező", "Optional")}
                  value={budget}
                  onChange={(e) => amount(e.target.value)}
                />
              </label>
              <label>
                {t("Szobák száma", "Rooms")}
                <input
                  type="number"
                  min={1}
                  max={100}
                  step={0.5}
                  value={rooms}
                  onChange={(e) => size(e.target.value)}
                  placeholder={t("Nem kötelező", "Optional")}
                />
              </label>
            </>
          )}
          {step === 3 && (
            <>
              <p className="auth-summary">
                {roles.find(([key]) => key === intent)?.[1]} · {place} ·{" "}
                {t(kind)}{" "}
                {budget &&
                  " · " +
                    Number(budget).toLocaleString("hu-HU") +
                    (rent ? t(" Ft/hó", " Ft/month") : " M Ft")}
              </p>
              <label>
                {t("Időzítés", "Timeline")}
                <select value={time} onChange={(e) => when(e.target.value)}>
                  <option value="month">
                    {t("Egy hónapon belül", "Within one month")}
                  </option>
                  <option value="quarter">
                    {t("Három hónapon belül", "Within three months")}
                  </option>
                  <option value="later">
                    {t("Még tájékozódom", "Just exploring")}
                  </option>
                </select>
              </label>
              {!owner && (
                <label className="consent">
                  <input
                    type="checkbox"
                    checked={contact}
                    onChange={(e) => receive(e.target.checked)}
                  />
                  <span>
                    <b>
                      {t(
                        "Kérem a hozzám illő otthonokat a hirdetőktől.",
                        "Let advertisers send me matching homes."
                      )}
                    </b>{" "}
                    {t(
                      "Az oldalon és e-mailben is érkezhetnek, naponta legfeljebb öt. A hirdetők csak összesített létszámot látnak, a nevedet és a címedet nem. Bármikor kikapcsolhatod.",
                      "They may arrive here and by email, five a day at most. Advertisers see only a total, never your name or address. Turn it off anytime."
                    )}
                  </span>
                </label>
              )}
              {!owner && (
                <label className="consent">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => agree(e.target.checked)}
                  />
                  {t(
                    "Az igényeim név nélkül szerepelhetnek a keresleti statisztikákban. Nem kötelező.",
                    "Include my preferences in anonymous demand estimates. Optional."
                  )}
                </label>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <Button disabled={busy} className="action" type="submit">
            {step < 3 ? t("Tovább", "Continue") : t("Befejezés", "Finish")}
            <ArrowRight size={16} />
          </Button>
          <small className="auth-note">
            {t("Bejelentkezve", "Signed in")} · {store.user?.email} ·{" "}
            <button
              type="button"
              disabled={busy}
              onClick={() => store.logout()}
            >
              {t("Kijelentkezés", "Sign out")}
            </button>
          </small>
        </form>
      </div>
    </AccountWelcome>
  )
}
