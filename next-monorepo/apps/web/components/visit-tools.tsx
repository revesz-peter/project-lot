import { useCopy } from "./language"
import { ClipboardCheck, MapPin } from "lucide-react"
import { useStored } from "@/lib/account-store"
import { hasAreaData } from "@/lib/rentals"
import { type Home } from "@/lib/homes"
import { market, valueLabel } from "@/lib/district-market"
import {
  areaOf,
  environment,
  hubs,
  journey,
  modes,
  unpackTrip,
} from "@/lib/neighborhood"
import { useState } from "react"
import { TravelFields } from "./travel"
import { Orb } from "./brand"
import type { Filters } from "@/lib/search"

// Completed items are stored by their Hungarian text. Translate for display only.
function checklist(h: Home): [string, string][] {
  const d = h.details
  return [
    h.kind === "Lakás"
      ? [
          "Kérdezd meg, várható-e felújítás vagy rendkívüli befizetés a házban.",
          "Ask whether the building expects renovations or extra payments.",
        ]
      : [
          "Nézd meg a tető állapotát és a falak alját nedvesedés miatt.",
          "Check the roof, and the base of the walls for damp.",
        ],
    h.gallery
      ? [
          "Mérd le a galéria alatti és feletti belmagasságot.",
          "Measure the headroom above and below the mezzanine.",
        ]
      : h.layout
        ? [
            "Ellenőrizd a rajzon szereplő méreteket és az ajtók nyitásirányát.",
            "Check the plan’s measurements and which way the doors open.",
          ]
        : [
            "Kérj méretezett alaprajzot, és ellenőrizd a szobák közötti átjárást.",
            "Ask for a floor plan with measurements and check how the rooms connect.",
          ],
    h.custom
      ? [
          "Kérj téli számlát, és ellenőrizd a fűtést.",
          "Ask for a winter bill and check the heating.",
        ]
      : [
          "Kérj téli számlát. A hirdetés szerinti fűtés " +
            d.heating.toLocaleLowerCase("hu-HU") +
            ".",
          "Ask for a winter bill and check the heating described in the listing.",
        ],
    h.lift === false
      ? [
          "Járd végig a lépcsőt. Beférnek a bútorok a fordulóknál?",
          "Walk up the stairs. Will your furniture fit around the turns?",
        ]
      : h.balcony
        ? [
            "Próbáld ki az erkélyajtót, nézd meg a burkolatot és a vízelvezetést.",
            "Try the balcony door and check the flooring and drainage.",
          ]
        : [
            "Ellenőrizd a nyílászárók záródását, a falak állapotát.",
            "Check that the windows and doors close well, and the state of the walls.",
          ],
    h.gardenSize
      ? [
          "Tisztázd a kert határait és a saját használatú területeket.",
          "Clarify the garden boundaries and which areas are private.",
        ]
      : [
          "Hallgasd meg a zajt nyitott és csukott ablaknál is.",
          "Listen for noise with the windows open and closed.",
        ],
    ...((h.lease
      ? [
          [
            "Tisztázd a kaució visszafizetését és a felmondási időt.",
            "Clarify how the deposit is returned and the notice period.",
          ],
          [
            "Egyezzetek meg a leltárról és a mérőórák átadásáról.",
            "Agree on the inventory and meter readings.",
          ],
        ]
      : [
          [
            "Kérj friss tulajdoni lapot" +
              (h.kind === "Lakás"
                ? " és társasházi alapító okiratot."
                : " és térképmásolatot."),
            h.kind === "Lakás"
              ? "Ask for a recent title deed and the building’s founding document."
              : "Ask for a recent title deed and a cadastral map.",
          ],
        ]) as [string, string][]),
    [
      "Egyeztesd a költözés idejét. A hirdetés szerint " + d.available + ".",
      "Agree on a moving date and compare it with the listing.",
    ],
  ]
}
export function VisitList({
  home,
  filters = {},
}: {
  home: Home
  filters?: Filters
}) {
  const tr = useCopy()

  const [done, save] = useStored<string[]>("visit:" + home.id, [])
  const items = checklist(home)
  const list = items.map(([hu]) => hu)
  const [extra, setExtra] = useStored<string[]>("visit-extra:" + home.id, [])
  const [text, write] = useState("")
  const tasks = [...list, ...extra]
  return (
    <details className="disclose visit-list">
      <summary>
        <ClipboardCheck size={16} />
        {tr("Bejárási lista")}{" "}
        <b>
          {tasks.filter((t) => done.includes(t)).length}/{tasks.length}
        </b>
      </summary>
      <div className="visit-intro">
        <Orb size={21} />
        <span>
          Lea · {home.area} ·{" "}
          {filters.metro
            ? tr(
                "Mérd le gyalog a metróhoz vezető utat.",
                "Time the walk to the metro."
              )
            : filters.quiet
              ? tr("Nézd meg este is a környéket.")
              : tr("A hirdetés alapján ezt nézném meg.")}
        </span>
      </div>
      {tasks.map((t, i) => (
        <div className="visit-line" key={t}>
          <label>
            <input
              type="checkbox"
              checked={done.includes(t)}
              onChange={() =>
                save(
                  done.includes(t) ? done.filter((x) => x !== t) : [...done, t]
                )
              }
            />
            <span>{items[i] ? tr(...items[i]) : t}</span>
          </label>
          {i >= list.length && (
            <button
              aria-label={tr("Saját tétel törlése")}
              type="button"
              onClick={() => {
                setExtra(extra.filter((x) => x !== t))
                save(done.filter((x) => x !== t))
              }}
            >
              ×
            </button>
          )}
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (
            text.trim() &&
            !tasks.includes(text.trim()) &&
            setExtra([...extra, text.trim()])
          )
            write("")
        }}
      >
        <input
          placeholder={tr("Saját kérdés…")}
          aria-label={tr("Saját kérdés")}
          value={text}
          maxLength={140}
          onChange={(e) => write(e.target.value)}
        />
        <button
          className="chip"
          type="submit"
          disabled={!text.trim() || tasks.includes(text.trim())}
        >
          {tr("Hozzáadás")}
        </button>
      </form>
    </details>
  )
}
export function AreaFacts({ home, trip }: { home: Home; trip?: string }) {
  const tr = useCopy()

  const area = areaOf(home)
  const env = environment(area)
  const benchmark =
    home.kind === "Lakás" ? market.find((row) => row.name === area) : undefined
  const layer = home.lease ? "rentMeter" : "price"
  const [target, set] = useState(trip ?? "")
  const route = unpackTrip(target) ?? { hub: 0, mode: 0, limit: 30 }
  const time = journey(area, route.hub, route.mode)
  return (
    <section className="area-detail">
      <h2>
        <MapPin size={16} />
        {tr("Környék és utazás")}
      </h2>
      {benchmark && (
        <p className="district-reference">
          <a
            className="market-link"
            href={
              "?view=terkep&layer=" +
              layer +
              "&place=" +
              encodeURIComponent(area) +
              (home.lease ? "&rent=1" : "")
            }
          >
            {home.lease
              ? tr("Medián havi lakbér", "Median asking rent per month")
              : tr("Medián irányár", "Median asking price")}{" "}
            · {valueLabel(layer, benchmark[layer])}/m² →
          </a>
          <small>
            {tr(area)} · {tr("lakások", "apartments")} ·{" "}
            {tr("2026. dec. 22.", "22 Dec 2026")}
          </small>
        </p>
      )}
      {home.district && (
        <a
          className="inline"
          href={
            "?view=terkep&layer=noise&place=" +
            encodeURIComponent(area) +
            (home.lease ? "&rent=1" : "") +
            (target ? "&trip=" + target : "")
          }
        >
          {tr("Zajtérkép megnyitása →")}
        </a>
      )}
      <p>
        {tr(area)} {tr("· fiktív környékadatok")}
      </p>
      <div className="local-facts">
        <span>
          {tr("Kültéri nappali zaj")}
          <b>{hasAreaData(area) ? env.noise + " dB" : tr("Nincs adat")}</b>{" "}
          {hasAreaData(area) && env.source}
        </span>
        <span>
          {home.lease ? (
            <>
              {tr("Költözhető")}
              <b>{home.details.available}</b>Min. {home.lease.months}{" "}
              {tr("hónap")}
            </>
          ) : (
            <>
              {tr("Vevői verseny")}
              <b>
                {env.offers} {tr("ajánlat")}
              </b>
              {tr("ingatlanonként · 30 nap")}
            </>
          )}
        </span>
        <span>
          {tr("Hirdetés kora")}
          <b>
            {home.custom
              ? tr("Nincs adat")
              : home.details.listedDays + tr(" nap")}
          </b>
          {home.soon ? tr("Előhirdetés") : tr("Aktív hirdetés")}
        </span>
      </div>
      <TravelFields value={target} change={(t) => set(t ?? "")} always />
      <p aria-live="polite">
        {hubs[route.hub]} · {tr(modes[route.mode] ?? "")} ·{" "}
        <b>
          {!time
            ? tr("Nincs útvonal")
            : time +
              tr(" perc") +
              (target
                ? time <= route.limit
                  ? tr(" · Belefér")
                  : tr(" · Túllépi a keretet")
                : "")}
        </b>
      </p>
    </section>
  )
}
