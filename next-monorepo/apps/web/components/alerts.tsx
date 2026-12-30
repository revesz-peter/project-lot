import { useCatalogue } from "@/lib/public-catalogue"
import { changes } from "@/lib/watch"
import { useStored } from "@/lib/account-store"
import { useCopy } from "./language"
import { TravelFields } from "./travel"
import { useCatalog } from "@/lib/board"
import { useState, useRef } from "react"
import { motion } from "motion/react"
import Image from "next/image"
import {
  ArrowLeft,
  ArrowRight,
  BellPlus,
  Mail,
  Pause,
  Pencil,
  Play,
  Trash2,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { priceDrop, homePhoto, price, type Home } from "@/lib/homes"
import {
  withKind,
  labels,
  enteredBudget,
  matches,
  kinds,
  places,
  selectedDistricts,
  type Filters,
} from "@/lib/search"
import { DistrictPicker, summary, type Alert } from "./filters"

import { ChoiceCard, HomeFeatures, Progress } from "./onboarding"

const steps = [
  [
    "Hol keresel otthont?",
    "Válassz egy környéket. Más területekre külön figyelőt is beállíthatsz.",
  ],
  [
    "Milyen ingatlant keresel?",
    "Ha még több típus is érdekel, válaszd a „Mindegyik” lehetőséget.",
  ],
  [
    "Mekkora a kereted?",
    "Az árakat millió forintban add meg. Amit üresen hagysz, arra nem szűrünk.",
  ],
  [
    "Mi nélkülözhetetlen?",
    "Csak azokat jelöld meg, amelyekhez mindenképp ragaszkodsz.",
  ],
  [
    "Milyen otthonokat figyeljünk?",
    "Nézd át az összefoglalót. Az értesítőt később bármikor szüneteltetheted.",
  ],
] as const

function Digest({ alert, open }: { alert: Alert; open?: (h: Home) => void }) {
  const tr = useCopy()

  const { items: homes } = useCatalog()
  const items = homes.filter((h) => matches(h, alert.filters))
  return (
    <section className="digest">
      <h3>
        <Mail size={16} /> {tr("Jelenlegi találatok", "Current matches")}
      </h3>
      <p>
        {alert.paused ? tr("Szünetel") : tr("Alkalmazáson belül", "In app")}
      </p>
      <strong>
        {items.length
          ? items.length + tr(" otthon a keresésed alapján")
          : tr("Jelenleg nincs találat")}
      </strong>
      {items.map((h) => {
        const content = (
          <>
            <Image
              unoptimized
              src={homePhoto(h, 0)}
              alt=""
              width={56}
              height={42}
            />
            <span>
              {h.soon
                ? tr("Hamarosan · ")
                : alert.filters.follow
                  ? "Elindult · "
                  : ""}
              {h.area}
              <small>
                {price(h.price)} · {h.size} m² · {h.rooms} {tr("szoba")}
              </small>
              {priceDrop(h) > 0 && (
                <small className="cut-text">
                  {enteredBudget(h, alert.filters)
                    ? tr("Most már belefér a keretedbe")
                    : tr("Árcsökkenés")}{" "}
                  · −{price(priceDrop(h))}
                  {h.details.changedDays &&
                    " · " + h.details.changedDays + tr(" napja")}
                </small>
              )}
            </span>
          </>
        )
        return open ? (
          <button className="digest-item" key={h.id} onClick={() => open(h)}>
            {content}
            <ArrowRight size={16} />
          </button>
        ) : (
          <div key={h.id} className="digest-item">
            {content}
          </div>
        )
      })}
      <p>
        {tr(
          "Előnézet az aktuális hirdetésekből. A figyelő az oldalon jelez, e-mailt nem küld.",
          "A preview from current listings. This alert appears on the site and sends no email."
        )}
      </p>
    </section>
  )
}

export function Onboarding({
  initial,
  save,
  cancel,
}: {
  initial: Alert
  save: (a: Alert) => void
  cancel: () => void
}) {
  const tr = useCopy()

  const [step, go] = useState(initial.filters.follow ? 4 : 0)
  const [f, set] = useState(initial.filters)
  const feed = useCatalogue()
  const [hidden] = useStored<string[]>("hidden", [])
  const [title, subtitle] = f.follow
    ? [
        "Értesítés az értékesítés indulásáról",
        "Az indulást a Figyelők között láthatod.",
      ]
    : steps[step]!
  const heading = useRef<HTMLHeadingElement>(null)
  const { items: homes } = useCatalog()
  const count = homes.filter((h) => matches(h, f)).length
  const invalid =
    (f.min ?? 0) > (f.max ?? Infinity) ||
    (f.size ?? 0) > (f.maxSize ?? Infinity)
  const alert = {
    ...initial,
    filters: f,
    prices: feed ? changes(feed, { filters: f }, hidden).prices : undefined,
  }
  function move(to: number) {
    go(to)
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }
  function card(
    label: string,
    description: string,
    selected: boolean,
    onSelect: () => void
  ) {
    return (
      <ChoiceCard
        key={label}
        label={label}
        description={description}
        selected={selected}
        onSelect={onSelect}
      />
    )
  }
  function field(
    key: "min" | "max" | "size" | "rooms" | "maxSize" | "plot",
    label: string
  ) {
    return (
      <label>
        {label}
        <input
          type="number"
          step={key === "min" || key === "max" ? "any" : 1}
          min="0"
          placeholder={tr("Nincs megadva")}
          value={f[key] ?? ""}
          onChange={(e) =>
            set({
              ...f,
              [key]: e.target.value ? Number(e.target.value) : undefined,
              ...(key === "max" ? { strict: false } : {}),
            })
          }
        />
      </label>
    )
  }
  return (
    <form
      className="watch-setup stack"
      onSubmit={(e) => {
        e.preventDefault()
        if (step < 4) move(step + 1)
        else if (!invalid) save(alert)
      }}
    >
      <div className="actions">
        <span>
          {f.follow
            ? tr("Előhirdetés követése")
            : tr("Hirdetésfigyelő · ") + (step + 1) + " / 5"}
        </span>
        <button type="button" className="inline" onClick={cancel}>
          {tr("Mégse")}
        </button>
      </div>
      {!f.follow && <Progress step={step} total={steps.length} />}
      <motion.div
        key={step}
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
        className="stack"
      >
        <div>
          <h2 tabIndex={-1} ref={heading}>
            {tr(title)}
          </h2>
          <p className="note">{tr(subtitle)}</p>
        </div>
        {step === 0 && (
          <>
            <div className="pills">
              {["Budapest", "Buda", "Pest", "Balaton", "Érd"].map((place) => (
                <button
                  type="button"
                  className="chip"
                  key={place}
                  aria-pressed={f.place === place}
                  onClick={() =>
                    set({ ...f, place: f.place === place ? undefined : place })
                  }
                >
                  {place}
                </button>
              ))}
            </div>
            <label>
              {tr("Település vagy városrész")}
              <select
                value={
                  selectedDistricts(f.place).length
                    ? "Budapest"
                    : (f.place ?? "")
                }
                onChange={(e) =>
                  set({ ...f, place: e.target.value || undefined })
                }
              >
                <option value="">{tr("Bárhol")}</option>
                {f.place &&
                  !selectedDistricts(f.place).length &&
                  !places.includes(f.place) && <option>{f.place}</option>}
                {places
                  .filter((p) => !p.endsWith(" kerület"))
                  .map((p) => (
                    <option key={p}>{p}</option>
                  ))}
              </select>
            </label>
            <DistrictPicker
              place={f.place}
              select={(place) => set({ ...f, place })}
            />
          </>
        )}
        {step === 1 && (
          <div className="setup-choices">
            {([undefined, ...kinds] as const).map((kind) => {
              const number = homes.filter((h) =>
                matches(h, withKind(f, kind))
              ).length
              return card(
                kind ?? "Mindegyik",
                number + " jelenlegi találat",
                f.kind === kind,
                () => set(withKind(f, kind))
              )
            })}
          </div>
        )}
        {step === 2 && (
          <>
            <div className="pair">
              {field("min", "Min. ár (M Ft)")}
              {field("max", f.strict ? "Ár alatt (M Ft)" : "Max. ár (M Ft)")}
            </div>
            <div className="pair">
              {field("size", "Min. méret (m²)")}
              {field("maxSize", "Max. méret (m²)")}
            </div>
            <div className="pair">
              {field("rooms", "Min. szobaszám")}
              {f.kind !== "Lakás" && field("plot", "Min. telek (m²)")}
            </div>
            {invalid && (
              <p role="alert">A felső határ nem lehet kisebb az alsónál.</p>
            )}
          </>
        )}
        {step === 3 && (
          <>
            <HomeFeatures filters={f} change={set} />
            <TravelFields
              value={f.trip}
              change={(trip) => set({ ...f, trip })}
            />
            <label>
              {tr("Hirdető")}
              <select
                value={f.seller ?? ""}
                onChange={(e) =>
                  set({
                    ...f,
                    seller: (e.target.value as Filters["seller"]) || undefined,
                  })
                }
              >
                <option value="">{tr("Összes")}</option>
                <option value="Magánszemély">{tr("Magánszemély")}</option>
                <option value="Ingatlanközvetítő">
                  {tr("Ingatlanközvetítő")}
                </option>
              </select>
            </label>
          </>
        )}
        {step === 4 && (
          <>
            <p>
              {tr(
                "Az értesítéseket a Fiókom → Figyelők alatt találod.",
                "Updates will appear under Account → Alerts."
              )}
            </p>
            <Digest alert={alert} />
          </>
        )}
      </motion.div>
      <div className="watch-summary" aria-live="polite">
        <strong>
          {count} {tr("jelenlegi találat")}
        </strong>
        <p>{summary(f)}</p>
        {!count && <p>Új találatra így is beállíthatsz figyelőt.</p>}
      </div>
      <div className="actions">
        {step > 0 && !f.follow ? (
          <button
            type="button"
            className="inline"
            onClick={() => move(step - 1)}
          >
            <ArrowLeft />
            {tr("Vissza")}
          </button>
        ) : (
          <span />
        )}
        <Button
          type="submit"
          className="action"
          disabled={step === 2 && invalid}
        >
          {step === 4 ? tr("Figyelő mentése") : tr("Tovább")}
          <ArrowRight />
        </Button>
      </div>
    </form>
  )
}

export function Watchlist({
  alerts,
  configure,
  save,
  open,
  search,
  selected,
  filters,
}: {
  alerts: Alert[]
  configure: (f: Filters, a?: Alert) => void
  save: (a: Alert[]) => boolean
  open: (h: Home) => void
  search: (f: Filters) => void
  selected: string | null
  filters: Filters
}) {
  const tr = useCopy()

  const { items: homes } = useCatalog()
  const feed = useCatalogue()
  const [hidden] = useStored<string[]>("hidden", [])
  const [preview, toggle] = useState(selected)
  const [deleting, confirm] = useState<string>()
  return (
    <section className="watchlist stack">
      <div className="actions">
        <h2>
          {tr("Eladó ingatlanok (", "For sale (")}
          {alerts.length})
        </h2>
        <Button className="action" onClick={() => configure(filters)}>
          <BellPlus />
          {tr("Új figyelő")}
        </Button>
      </div>
      {!alerts.length && (
        <div className="watch-empty">
          <h3>{tr("Milyen otthont keresel?")}</h3>
          <p>
            {tr(
              "Öt rövid lépésben megadhatod, milyen hirdetésekről szeretnél értesítést kapni.",
              "Choose which listings to hear about in five short steps."
            )}
          </p>
          {labels(filters).length > 0 && (
            <p className="note">
              {tr(
                "A legutóbbi keresésedből indulunk ki.",
                "Starting from your latest search."
              )}{" "}
              {summary(filters)}
            </p>
          )}
        </div>
      )}
      {alerts.map((a) => (
        <article className="watch-card" key={a.id}>
          <div className="actions">
            <button className="inline" onClick={() => search(a.filters)}>
              {summary(a.filters) ||
                tr("Minden eladó ingatlan", "All homes for sale")}
              <ArrowRight />
            </button>
            <span>{a.paused ? tr("Szünetel") : tr("Aktív", "Active")}</span>
          </div>
          <p className="note">
            {a.email} · {homes.filter((h) => matches(h, a.filters)).length}{" "}
            {tr("találat")}
          </p>
          <div className="controls">
            <button
              className="inline"
              aria-expanded={preview === a.id}
              onClick={() => toggle(preview === a.id ? null : a.id)}
            >
              <Mail />
              {tr("Előnézet")}
            </button>
            <button className="inline" onClick={() => configure(a.filters, a)}>
              <Pencil />
              {tr("Szerkesztés")}
            </button>
            <button
              className="inline"
              onClick={() =>
                save(
                  alerts.map((x) =>
                    x.id === a.id
                      ? {
                          ...a,
                          paused: !a.paused,
                          prices: feed
                            ? changes(feed, a, hidden).prices
                            : a.prices,
                        }
                      : x
                  )
                )
              }
            >
              {a.paused ? <Play /> : <Pause />}
              {a.paused ? tr("Folytatás") : tr("Szünet")}
            </button>
            <button
              className="circle"
              aria-label={tr("Figyelő törlése")}
              onClick={() => confirm(a.id)}
            >
              <Trash2 />
            </button>
          </div>
          {deleting === a.id && (
            <div className="controls">
              {tr("Törlöd a figyelőt?")}
              <button className="textlink" onClick={() => confirm(undefined)}>
                {tr("Mégse")}
              </button>
              <button
                className="textlink"
                onClick={() => {
                  save(alerts.filter((x) => x.id !== a.id))
                  confirm(undefined)
                }}
              >
                {tr("Törlés")}
              </button>
            </div>
          )}
          {preview === a.id && <Digest alert={a} open={open} />}
        </article>
      ))}
      <p className="note">
        {tr(
          "A figyelők az oldalon jeleznek. E-mailt nem küldünk.",
          "Alerts appear in the app. No emails are sent."
        )}
      </p>
    </section>
  )
}
