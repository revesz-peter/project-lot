"use client"
import { changes, type RentalWatch as Watch } from "@/lib/watch"
import { refineSearch } from "@/lib/lea-search"
import { useCatalogue } from "@/lib/public-catalogue"
import { useCopy } from "./language"
import { useState } from "react"
import { ShowRest } from "./show-rest"
import { useSearchParams } from "next/navigation"
import {
  Sparkles,
  X,
  Search,
  SlidersHorizontal,
  Bell,
  Check,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { useStored } from "@/lib/account-store"
import { money } from "@/lib/homes"
import { featuredIds, furnishings, type Ad } from "@/lib/seller"
import {
  costs,
  rentalExamples,
  isRental,
  readRent,
  parseRent,
  rentLabels,
  rentUrl,
  catalogHome,
  fitsRental,
  sharedFilters,
  type RentSearch,
  type Rental,
} from "@/lib/rentals"
import {
  searchUrl,
  normalize,
  places,
  kinds,
  selectedDistricts,
} from "@/lib/search"
import { DealSwitch } from "./lease"
import { TravelFields } from "./travel"
import { DistrictPicker } from "./filters"
import { AreaExplorer } from "./area-explorer-lazy"
import { Orb } from "./brand"

import { Listing } from "./listing"
import { BrowsePanel } from "./lea"
import {
  ConversationLog,
  messageHistory,
  type Conversation,
} from "./conversation"
import { LeaInput, SearchStarters } from "./lea-input"

type Go = (url: string) => void
function rentTitle(a: Rental) {
  const district = a.lease.district
  return [
    a.city,
    district && !a.area.startsWith(district) ? district + " kerület" : "",
    a.area,
  ]
    .filter(Boolean)
    .join(", ")
}

function RentalFilters({
  f,
  change,
  ads,
}: {
  f: RentSearch
  change: (f: RentSearch) => void
  ads: Rental[]
}) {
  const tr = useCopy()

  function patch(p: RentSearch) {
    change({ ...f, ...p })
  }
  const selected = selectedDistricts(f.place)
  return (
    <div className="rent-options">
      <div className="rent-fields">
        <label>
          {tr("Település vagy városrész")}
          <select
            value={selected.length ? "Budapest" : (f.place ?? "")}
            onChange={(e) => patch({ place: e.target.value || undefined })}
          >
            <option value="">{tr("Bárhol")}</option>
            {[
              ...new Set([
                ...places,
                ...ads.flatMap((a) => [a.city, a.area]),
                f.place,
              ]),
            ]
              .filter((n) => n && !selectedDistricts(n).length)
              .map((n) => (
                <option key={n} value={n}>
                  {tr(n ?? "")}
                </option>
              ))}
          </select>
        </label>
        <label>
          {tr("Ingatlan típusa")}
          <select
            value={f.kind ?? ""}
            onChange={(e) =>
              patch({
                kind: (e.target.value || undefined) as RentSearch["kind"],
              })
            }
          >
            <option value="">{tr("Összes")}</option>
            {kinds.map((n) => (
              <option key={n} value={n}>
                {tr(n)}
              </option>
            ))}
          </select>
        </label>
        {(
          [
            ["rentMin", "Min. lakbér (Ft/hó)"],
            ["rentMax", "Max. lakbér (Ft/hó)"],
            ["totalMax", "Teljes havi keret (Ft)"],
            ["depositMax", "Max. kaució (hó)"],
            ["size", "Min. méret (m²)"],
            ["rooms", "Min. szobaszám"],
            ["months", "Ennyi hónapra bérelném"],
          ] as const
        ).map(([k, label]) => (
          <label key={k}>
            {tr(label)}
            <input
              type="number"
              placeholder={tr("Mindegy")}
              min={k === "months" ? 1 : 0}
              step={k === "rooms" ? 0.5 : 1}
              value={f[k] ?? ""}
              onChange={(e) =>
                patch({ [k]: e.target.value ? +e.target.value : undefined })
              }
            />
          </label>
        ))}
        <label>
          {tr("Költözés legkésőbb")}
          <input
            type="date"
            value={f.by ?? ""}
            onChange={(e) => patch({ by: e.target.value || undefined })}
          />
        </label>
        <label>
          {tr("Bútorozottság")}
          <select
            value={f.furnished ?? ""}
            onChange={(e) =>
              patch({
                furnished: furnishings.find((n) => n === e.target.value),
              })
            }
          >
            <option value="">{tr("Mindegy")}</option>
            {furnishings.map((n) => (
              <option key={n} value={n}>
                {tr(n)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <DistrictPicker place={f.place} select={(place) => patch({ place })} />
      <div className="pills">
        {(
          [
            ["pets", "Kisállat hozható"],
            ["balcony", "Erkély"],
            ["lift", "Lift"],
            ["garden", "Kert"],
            ["garage", "Garázs"],
            ["metro", "Metró a közelben"],
            ["quiet", "Csendes környék"],
            ["plan", "Alaprajzzal"],
          ] as const
        ).map(([key, name]) => (
          <button
            type="button"
            className="chip"
            key={key}
            aria-pressed={!!f[key]}
            onClick={() => patch({ [key]: !f[key] })}
          >
            {tr(String(name))}
          </button>
        ))}
      </div>
      <TravelFields value={f.trip} change={(trip) => patch({ trip })} />
    </div>
  )
}

export function useRentalCatalog() {
  const [workspace] = useStored<{ ads: Ad[]; office?: { plan: number } }>(
    "seller-v1",
    { ads: [] }
  )
  const live = (useCatalogue()?.listings ?? []).filter(
    (a): a is typeof a & Rental => isRental(a)
  )
  const ads = [
    ...live,
    ...workspace.ads.filter((a) => a.seed !== undefined).filter(isRental),
    ...rentalExamples,
  ].filter((a) => !a.paused)
  const featured = featuredIds(workspace.ads, workspace.office?.plan)
  return ads.map((a) => (featured.has(a.id) ? { ...a, featured: true } : a))
}
export function RentalBrowser({
  ads,
  go,
  session,
  updateSession,
  saved,
  toggle,
  short,
  showAll,
}: {
  ads: Rental[]
  go: Go
  short: boolean
  showAll: () => void
  session: Conversation
  updateSession: (value: Conversation) => void
  saved: string[]
  toggle: (id: string) => void
}) {
  const tr = useCopy()

  const params = useSearchParams()
  const feed = useCatalogue()
  const [watches, setWatches] = useStored<Watch[]>("rent-alerts", [])
  const [text, write] = useState(params.get("q") ?? "")
  const initial = readRent(params)
  const [draft, set] = useState(initial)
  const [panel, show] = useState<"filters" | "map" | null>(
    params.has("map") ? "map" : params.has("filters") ? "filters" : null
  )
  const [sort, order] = useState("latest")
  const [question, ask] = useState("")
  const [guided, guide] = useState(params.has("guide"))
  const filtered = ads.filter((a) => fitsRental(a, draft))
  const link = rentUrl(draft, text)
  const watchUrl = rentUrl(draft)
  const watching = watches.find((w) => w.url === watchUrl)
  const invalid = (draft.rentMin ?? 0) > (draft.rentMax ?? Infinity)
  const apply = () => {
    if (!invalid) {
      show(null)
      go(link)
    }
  }
  const budget = (a: Rental) =>
    sort === "total"
      ? costs(a, a.lease).monthly
      : sort === "upfront"
        ? costs(a, a.lease).upfront
        : +a.cost
  if (sort !== "latest") filtered.sort((a, b) => budget(a) - budget(b))
  if (params.get("listing"))
    return (
      <main className="shell rent-page">
        <h1>{tr("Ez a hirdetés jelenleg nem elérhető.")}</h1>
        <button className="chip" onClick={() => go(link)}>
          {tr("Kiadó ingatlanok")}
        </button>
      </main>
    )
  const visible = filtered
  const candidates = ads
  function send(q: string) {
    ask("")
    const words = normalize(q)
    const { next, changed, invalid } = refineSearch(q, draft, true)
    const rows = candidates.filter((a) => fitsRental(a, next))
    const cheapest = rows
      .slice()
      .sort((a, b) => costs(a, a.lease).monthly - costs(b, b.lease).monthly)[0]
    let reply =
      rows.length +
      tr(" találat. ", rows.length === 1 ? " match. " : " matches. ")
    if (invalid)
      reply = tr(
        "Az alsó határ nagyobb a felsőnél. A szűrőid nem változtak.",
        "The minimum exceeds the maximum. Your filters are unchanged."
      )
    else if (!cheapest)
      reply += tr(
        "Próbálj magasabb keretet vagy kevesebb szűrőt.",
        "Try raising your budget or removing a filter."
      )
    else if (/atlag|average/.test(words))
      reply +=
        tr("Az átlagos lakbér ", "Average rent is ") +
        money(
          Math.round(
            rows.reduce((sum, a) => sum + Number(a.cost), 0) / rows.length
          )
        ) +
        tr("/hó.")
    else if (
      changed ||
      /legolcsobb|havi|kaucio|talalat|koltseg|cheapest|monthly|deposit|cost/.test(
        words
      )
    ) {
      const c = costs(cheapest, cheapest.lease)
      reply +=
        tr(
          "A legkisebb becsült havi kiadás ",
          "The lowest estimated monthly cost is "
        ) +
        money(c.monthly) +
        " (" +
        rentTitle(cheapest) +
        tr("). A kaució ", "). The deposit is ") +
        money(c.deposit) +
        "."
    } else
      reply = tr(
        "Írd meg, hol keresel, mennyi a havi kereted, vagy kérdezz rá az átlagos lakbérre.",
        "Tell me where you want to live, set a monthly budget or ask about average rent."
      )
    updateSession({
      ...session,
      listings: [
        ...(session.listings ?? []),
        {
          question: tr(q),
          reply,
          after: 0,
          homeId: "",
          area: "",
          at: Date.now(),
        },
      ],
    })
    guide(false)
    if (changed && !invalid) go(rentUrl(next, ""))
  }
  return (
    <main className="browse-page shell">
      <BrowsePanel
        expanded={!!session.expanded || params.has("guide")}
        onExpand={(expanded) => updateSession({ ...session, expanded })}
      >
        <button
          className="chat-guide-switch inline"
          type="button"
          aria-expanded={guided}
          onClick={() => guide(!guided)}
        >
          <Sparkles size={16} />
          {guided ? tr("Vissza a beszélgetéshez") : tr("Segíts választani")}
        </button>
        <section
          className="guide-chat free-chat"
          aria-label={tr("Beszélgetés Leával")}
        >
          {guided ? (
            <div className="stack">
              <p>{tr("Mi a legfontosabb az albérletnél?")}</p>
              {[
                "Kisállat hozható",
                "Bútorozott lakás",
                "Azonnal költözhető",
                "Rezsivel 300 ezerig",
                "Szűrők törlése",
              ].map((q) => (
                <button key={q} className="chip" onClick={() => send(q)}>
                  {tr(q)}
                </button>
              ))}
            </div>
          ) : session.listings?.length ? (
            <ConversationLog session={session} full />
          ) : (
            <SearchStarters rent send={send} />
          )}
          <LeaInput
            history={messageHistory(session)}
            value={question}
            onChange={ask}
            send={send}
            placeholder={tr("Kérdezz vagy pontosíts…")}
          />
          <div className="guide-tools">
            <span className="sample-note">
              {tr(
                "A találatok mintákat is tartalmazhatnak.",
                "Results may include sample homes."
              )}
            </span>
          </div>
        </section>
      </BrowsePanel>
      <div className="browse-content">
        <section className="compact">
          <div className="composer-wrap">
            <DealSwitch
              rent
              change={() => go(searchUrl(sharedFilters(draft)) + "&all=1")}
            />
            <div className="composer">
              <form
                className="query-row"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault()
                  apply()
                }}
              >
                <textarea
                  aria-label={tr("Ingatlan keresése")}
                  rows={2}
                  maxLength={500}
                  placeholder={tr("Kiadó lakás Budán 250 ezerig, kisállattal…")}
                  value={text}
                  onChange={(e) => {
                    const next = e.target.value
                    const changed = { ...draft }
                    for (const k of Object.keys(
                      parseRent(text)
                    ) as (keyof RentSearch)[])
                      delete changed[k]
                    write(next)
                    set({ ...changed, ...parseRent(next) })
                  }}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault()
                      apply()
                    }
                  }}
                />
                {text && (
                  <button
                    className="erase"
                    type="button"
                    aria-label={tr("Szöveg törlése")}
                    onClick={() => {
                      write("")
                      set({})
                    }}
                  >
                    <X size={18} />
                  </button>
                )}
                <div className="toolbar">
                  <button
                    type="button"
                    className="inline filter"
                    aria-expanded={panel === "filters"}
                    onClick={() => show(panel === "filters" ? null : "filters")}
                  >
                    <SlidersHorizontal />
                    {tr("Szűrők")}
                  </button>
                  <Button
                    className="action search"
                    type="submit"
                    disabled={invalid}
                  >
                    <Search />
                    {tr("Keresés")}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </section>
        <section className="inventory rent-content">
          {panel === "filters" && (
            <form
              className="rent-panel"
              onSubmit={(e) => {
                e.preventDefault()
                apply()
              }}
            >
              <RentalFilters
                ads={ads}
                f={draft}
                change={(f) => {
                  write("")
                  set(f)
                }}
              />
              <div className="rent-actions">
                <button
                  type="button"
                  className="inline"
                  onClick={() => {
                    write("")
                    set({})
                  }}
                >
                  {tr("Alaphelyzet")}
                </button>
                {invalid && (
                  <span role="alert">
                    {tr("A felső határ kisebb az alsónál.")}
                  </span>
                )}
                <Button className="action" disabled={invalid}>
                  {filtered.length} {tr("találat")}
                </Button>
              </div>
            </form>
          )}
          {panel === "map" && (
            <AreaExplorer
              inline
              filters={draft}
              rentals={ads.filter((a) =>
                fitsRental(a, { ...draft, place: undefined, trip: undefined })
              )}
              onSelect={(place, trip) => {
                show(null)
                go(rentUrl({ ...draft, place, trip }, ""))
              }}
            />
          )}
          {rentLabels(draft) && (
            <div className="rent-criteria">
              <Orb size={22} />
              {rentLabels(draft)}
              <button
                onClick={() => {
                  set({})
                  write("")
                  go(rentUrl({}, ""))
                }}
              >
                {tr("Törlés")}
              </button>
            </div>
          )}
          <div className="section-head rent-results">
            <h1>
              {filtered.length} {tr("találat")}
            </h1>
            <div className="controls">
              {" "}
              <select
                className="sort"
                aria-label={tr("Rendezés")}
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="latest">{tr("Legfrissebb")}</option>
                <option value="rent">{tr("Lakbér szerint")}</option>
                <option value="total">{tr("Teljes havi összeg")}</option>
                <option value="upfront">{tr("Beköltözési összeg")}</option>
              </select>
              <Button
                className="action"
                aria-pressed={!!watching}
                onClick={() =>
                  setWatches(
                    watching
                      ? watches.filter((w) => w !== watching)
                      : [
                          ...watches,
                          {
                            url: watchUrl,
                            filters: draft,
                            seen: filtered.map((a) => a.id),
                            prices: feed
                              ? changes(feed, { url: watchUrl, filters: draft })
                                  .prices
                              : undefined,
                          },
                        ]
                  )
                }
              >
                {watching ? <Check size={15} /> : <Bell size={15} />}
                {watching ? tr("Figyelő aktív") : tr("Figyelő beállítása")}
              </Button>
            </div>
          </div>
          {watches.length > 0 && (
            <details className="disclose">
              <summary>
                {tr("Albérletfigyelők ·")} {watches.length}
              </summary>
              <a className="textlink" href="/?account=1&tab=alerts">
                {tr(
                  "Új találatok és árcsökkenések",
                  "New matches and price drops"
                )}
              </a>
              {watches.map((w) => {
                const rows = ads.filter((a) => fitsRental(a, w.filters))
                return (
                  <div key={w.url} className="rent-watch">
                    <button
                      onClick={() => {
                        setWatches(
                          watches.map((x) =>
                            x === w
                              ? {
                                  ...w,
                                  seen: rows.map((a) => a.id),
                                  prices: feed
                                    ? changes(feed, w).prices
                                    : w.prices,
                                }
                              : x
                          )
                        )
                        go(w.url)
                      }}
                    >
                      {rentLabels(w.filters) || tr("Minden kiadó ingatlan")} ·{" "}
                      {changes(feed, w).updates.length} {tr("új")}
                    </button>
                    <button
                      className="chip"
                      onClick={() => setWatches(watches.filter((x) => x !== w))}
                    >
                      {tr("Törlés")}
                    </button>
                  </div>
                )
              })}
            </details>
          )}
          <div className={"listing-grid" + (short ? " short-list" : "")}>
            {visible.map((a, i) => (
              <Listing
                first={i === 0}
                key={a.id}
                landing={false}
                h={catalogHome(a)}
                withinBudget={false}
                trip={draft.trip}
                quiet={draft.quiet}
                favorite={saved.includes(a.id)}
                toggle={() => toggle(a.id)}
                open={() => go(link + "&listing=" + encodeURIComponent(a.id))}
              />
            ))}
            {short && visible.length > 12 && (
              <ShowRest total={visible.length} show={showAll} />
            )}
          </div>
          {!visible.length && (
            <div className="empty">
              <h2>{tr("Nincs megfelelő kiadó otthon")} </h2>
              <button
                className="chip"
                onClick={() => {
                  set({})
                  write("")
                  go(rentUrl())
                }}
              >
                {tr("Összes kiadó ingatlan")}
              </button>
            </div>
          )}
          <button
            className="chip rent-post"
            onClick={() => go("?view=elado&tab=create&rent=1")}
          >
            {tr("Ingatlan kiadása")}
          </button>
          <p className="rent-foot">
            {tr(
              "A havi becslés a lakbért, a közös költséget és a rezsit tartalmazza.",
              "Monthly estimates include rent, building charges and utilities."
            )}
          </p>
        </section>
      </div>
    </main>
  )
}
