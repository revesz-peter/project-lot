import { useTranslation } from "react-i18next"
import { useTransactionPrep } from "./transaction-prep"
import { useCopy } from "./language"
import { MonthlyComparison } from "./monthly-comparison"
import { useCatalog } from "@/lib/board"
import { useMessageRecall } from "./lea-input"
import { startTransition, useRef, useState, type ReactNode } from "react"
import Image from "next/image"
import { LeaPanel } from "./lea-panel"
import { LeaPause } from "./tile-field"
import { useTyping } from "./typing"
import {
  CircleAlert,
  CircleCheck,
  ArrowUp,
  ArrowRight,
  ArrowLeftRight,
  Check,
  ChevronRight,
  ChevronDown,
  Minus,
  X,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Modal } from "@workspace/ui/components/dialog"
import {
  address,
  homePrice,
  depositAmount,
  rentAmount,
  type Home,
  homePhoto,
  money,
  perMeter,
} from "@/lib/homes"
import { listingAnswer } from "@/lib/listing-answer"
import { type Filters, labels, matches } from "@/lib/search"
import {
  type Priority,
  baseline,
  criteria,
  market,
  monthly as cost,
  refine,
  sharedPreference,
  story,
  tradeoff,
  verdict,
} from "@/lib/lea"
import {
  ConversationLog,
  messageHistory,
  type ListingMessage,
  type Conversation,
} from "./conversation"
import { Orb } from "./brand"

function englishComparison(a: Home, b: Home) {
  const change = (delta: number) =>
    delta === 0
      ? "the same"
      : money(Math.abs(delta)) + (delta < 0 ? " less" : " more")
  const monthly = change(cost(a) - cost(b))
  const place = a.area || a.city
  if (a.lease && b.lease) {
    const upfront = (h: Home) => rentAmount(h) + depositAmount(h)
    return `${place} costs ${monthly} per month. The first rent payment and deposit together cost ${change(upfront(a) - upfront(b))}.`
  }
  if (a.custom || b.custom)
    return `${place} costs ${change(Math.round((a.price - b.price) * 1e6))} to buy. Monthly bills are missing.`
  return `${place} costs ${change(Math.round((a.price - b.price) * 1e6))} to buy. Utilities and building charges cost ${monthly} per month.`
}

export function LeaHeader({
  expanded,
  onToggle,
  label = "Kérdezz Leától",
}: {
  expanded: boolean
  onToggle: (open: boolean) => void
  label?: string
}) {
  const tr = useCopy()

  return (
    <header className="lea-header actions">
      <h2>
        <Orb size={33} />
        Lea
      </h2>
      <button
        className="lea-toggle inline"
        aria-expanded={expanded}
        type="button"
        onClick={() => onToggle(!expanded)}
      >
        {expanded ? tr("Bezárás") : tr(label)}
        <ChevronDown />
      </button>
    </header>
  )
}

type Context = {
  filters: Filters
  priority: Priority
  open: (x: Home) => void
}
type Props = Context & {
  session: Conversation
  add: (message: ListingMessage) => void
  h: Home
  items: Home[]
  saved: string[]
  recent: string[]
  search: (filters: Filters) => void
  compare?: (h: Home, other: Home) => void
}

function englishStory(h: Home, tr: ReturnType<typeof useCopy>) {
  if (h.lease) {
    return {
      intro: `Rent is ${money(rentAmount(h))}. With utilities and building charges, expect about ${money(cost(h))} per month.`,
      strength: `${tr(h.lease.furnished)} ${tr(h.kind).toLowerCase()}. ${h.lease.pets ? "Pets are welcome. " : ""}Available ${tr(h.details.available).toLowerCase()}.`,
      caution: `Budget ${money(rentAmount(h) + depositAmount(h))} for the first month and deposit. The minimum stay is ${h.lease.months} months. Check the notice period.`,
    }
  }
  if (h.custom)
    return {
      intro: "The asking price is " + money(perMeter(h)) + " per m².",
      strength: h.rooms + " rooms across " + h.size + " m².",
      caution: "Monthly running costs are missing. Ask for recent bills.",
    }
  const { diff } = market(h)
  const intro =
    Number.isFinite(diff) && diff !== 0
      ? `The price per m² is ${Math.abs(diff)}% ${diff > 0 ? "above" : "below"} the average for similar sample listings.`
      : `The asking price is ${money(perMeter(h))} per m².`
  return {
    intro,
    strength:
      `${h.rooms} ${h.rooms === 1 ? "room" : "rooms"} across ${h.size} m².` +
      (h.balcony ? ` There’s a ${h.balcony} m² balcony.` : "") +
      (h.metro ? ` The metro is a ${h.metro}-minute walk away.` : ""),
    caution: `Utilities and building charges total ${money(cost(h))} a month. Ask for recent bills, including a winter month.`,
  }
}

function Reading({
  h,
  filters,
  priority,
  preview = false,
}: {
  h: Home
  filters: Filters
  priority: Priority
  preview?: boolean
}) {
  const tr = useCopy()

  const { i18n } = useTranslation()
  const { intro, strength, caution } =
    i18n.language === "en" ? englishStory(h, tr) : story(h, filters, priority)
  const total = intro.length + strength.length + caution.length
  const [position, finish] = useTyping(total, 3800)
  const done = position >= total
  function line(text: string, start: number) {
    const n = done ? text.length : Math.max(0, position - start)
    return (
      <span className="typed">
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">
          {text.slice(0, n)}
          {n < text.length && n > 0 && <i />}
          <span style={{ visibility: "hidden" }}>{text.slice(n)}</span>
        </span>
      </span>
    )
  }
  if (preview) return line(intro, 0)
  return (
    <div className="reading">
      <p>{line(intro, 0)}</p>
      <div>
        <CircleCheck />
        <p>
          <b>{tr("Ami mellette szól")}</b>
          {line(strength, intro.length)}
        </p>
      </div>
      <div>
        <CircleAlert />
        <p>
          <b>{tr("Amire figyelnék")}</b>
          {line(caution, intro.length + strength.length)}
        </p>
      </div>
      {!done && (
        <button className="skip" onClick={finish}>
          {tr("Teljes szöveg")}
        </button>
      )}
    </div>
  )
}

export function Lea({
  h,
  items,
  filters,
  priority,
  session,
  add,
  open,
  compare,
  search,
  saved,
  recent,
}: Props) {
  const tr = useCopy()

  const [expanded, expand] = useState(false)
  const [opened] = useState(() => {
    const latest = session.listings?.at(-1)
    return latest?.homeId === h.id && !latest.question ? latest.at : undefined
  })
  const reading = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const previous = useRef(0)
  const toggle = useRef<HTMLButtonElement>(null)
  function mobile(open: boolean) {
    expand(open)
    if (open) {
      previous.current = window.scrollY
      requestAnimationFrame(() => {
        rail.current?.scrollIntoView({ block: "start" })
        rail.current?.focus({ preventScroll: true })
      })
    } else {
      requestAnimationFrame(() => {
        window.scrollTo(0, previous.current)
        toggle.current?.focus({ preventScroll: true })
      })
    }
  }
  const [dismissed, dismiss] = useState(false)
  const { items: inventory } = useCatalog()
  const prompt =
    !h.lease && !dismissed
      ? sharedPreference(saved, filters, inventory)
      : undefined
  const brief = labels(filters)
  const other = baseline(
    h,
    items,
    saved,
    recent,
    filters,
    priority,
    h.lease ? items : inventory
  )
  function action(fn: () => void) {
    startTransition(() => {
      expand(false)
      fn()
    })
  }
  function content() {
    return (
      <aside aria-label="Lea" className="assistant stack lea">
        <LeaHeader expanded={expanded} onToggle={mobile} />
        <div className="reading-body" ref={reading}>
          <ConversationLog session={session} currentHome={h.id} />
          <p className="chat-home">
            {h.area || h.city} · {tr(homePrice(h))}
          </p>
          <LeaPause at={opened} label={tr("Ár és környék összevetése")} reserve>
            <Reading h={h} filters={filters} priority={priority} />
          </LeaPause>
          <div className="lea-data">
            {brief.length > 0 && (
              <details className="check-list">
                <summary>
                  {criteria(h, filters).filter((c) => c.met).length} /{" "}
                  {brief.length} {tr("feltétel teljesül")}
                </summary>
                <Criteria h={h} filters={filters} />
              </details>
            )}
            <MarketFacts
              items={h.lease ? items : undefined}
              h={h}
              open={(x) => action(() => open(x))}
            />
            <div className="monthly-line line">
              <span>{tr("Havi kiadás")}</span>
              <strong>
                {h.custom && !h.lease
                  ? tr("Nincs adat", "Unknown")
                  : money(cost(h))}
              </strong>
            </div>
            {h.lease && (
              <div className="monthly-line line">
                <span>{tr("Első lakbér és kaució")}</span>
                <strong>{money(rentAmount(h) + depositAmount(h))}</strong>
              </div>
            )}
          </div>
          {other && compare && (
            <div className="versus">
              <button
                className="other-home"
                onClick={() => action(() => open(other.home))}
              >
                <Image
                  unoptimized
                  width={56}
                  height={42}
                  alt=""
                  src={homePhoto(other.home, 0)}
                />
                <span>
                  <small>{tr(other.source)}</small>
                  <strong>
                    {other.home.area || other.home.city} ·{" "}
                    {tr(homePrice(other.home))}
                  </strong>
                </span>
                <ChevronRight size={16} />
              </button>
              <p>
                {tr(
                  tradeoff(h, other.home, filters, priority),
                  englishComparison(h, other.home)
                )}
              </p>
              <Button
                className="compare-action action"
                variant="outline"
                onClick={() => action(() => compare(h, other.home))}
              >
                <ArrowLeftRight />
                {tr("Összehasonlítás")}
              </Button>
            </div>
          )}
          {prompt && (
            <div className="pattern">
              <p>{prompt.question}</p>
              <div className="controls">
                <button
                  className="chip"
                  onClick={() => action(() => search(prompt.next))}
                >
                  {tr("Igen,")} {prompt.count} {tr("találat")}
                </button>
                <button className="textlink" onClick={() => dismiss(true)}>
                  {tr("Most nem")}
                </button>
              </div>
            </div>
          )}
        </div>
        <Questions
          session={session}
          add={(message) => {
            add(message)
            if (reading.current) reading.current.scrollTop = 0
            if (expanded) rail.current?.scrollIntoView({ block: "start" })
          }}
          search={(f) => action(() => search(f))}
          h={h}
          other={other?.home}
          priority={priority}
          filters={filters}
        />
      </aside>
    )
  }
  return (
    <LeaPanel detail>
      <div
        className="rail"
        ref={rail}
        tabIndex={-1}
        data-expanded={expanded}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (expanded) mobile(false)
          }
        }}
      >
        {content()}
      </div>
      {!expanded && (
        <button
          className="mobile-lea"
          ref={toggle}
          onClick={() => mobile(true)}
        >
          <Orb size={32} />
          <span>
            <b>Lea · {h.area}</b>
            <Reading h={h} filters={filters} priority={priority} preview />
          </span>
          <ChevronRight size={18} />
        </button>
      )}
    </LeaPanel>
  )
}

function Criteria({ h, filters }: { h: Home; filters: Filters }) {
  const tr = useCopy()

  return (
    <ul>
      {criteria(h, filters).map((c) => (
        <li key={c.key}>
          {c.met ? <Check /> : c.unknown ? <Minus /> : <X />}
          {c.label}
          <span>
            {c.met ? tr("Igen") : c.unknown ? tr("Nincs adat") : tr("Nem")}
          </span>
        </li>
      ))}
    </ul>
  )
}

function MarketFacts({
  h,
  open,
  items,
}: {
  h: Home
  items?: Home[]
  open: Context["open"]
}) {
  const tr = useCopy()

  const { items: inventory } = useCatalog()
  const { peers, avg } = market(h, items ?? inventory)
  if (!peers.length) return null
  const unit = perMeter(h)
  return (
    <details className="market-info">
      <summary>
        {h.lease
          ? tr("Havi lakbér négyzetméterenként")
          : tr("Négyzetméterárak a mintában")}
      </summary>
      {(
        [
          ["Ez az ingatlan", unit],
          ["Mintaátlag", avg],
        ] as const
      ).map(([label, n]) => (
        <div className="stat" key={label}>
          <div className="line">
            {tr(label)}
            <b>{money(n)}/m²</b>
          </div>
          <div>
            <i style={{ width: (100 * n) / Math.max(unit, avg) + "%" }} />
          </div>
        </div>
      ))}
      <p className="note mt-3">
        {peers.length} {tr("másik")} {tr(h.kind).toLowerCase()}{" "}
        {tr("a mintában")}
      </p>
      {peers
        .filter((p) => (items ?? inventory).some((item) => item.id === p.id))
        .map((p) => (
          <button key={p.id} className="line" onClick={() => open(p)}>
            {p.area}
            <b>{money(perMeter(p))}/m²</b>
          </button>
        ))}
    </details>
  )
}

function Questions({
  session,
  add,
  h,
  other,
  filters,
  priority,
  search,
}: {
  search: Props["search"]
  session: Conversation
  add: Props["add"]
  h: Home
  other?: Home
  filters: Filters
  priority: Priority
}) {
  const tr = useCopy()

  const [question, ask] = useState("")
  const prep = useTransactionPrep({
    id: h.id,
    label: address(h),
    asking: homePrice(h),
    rent: !!h.lease,
  })
  const recall = useMessageRecall(messageHistory(session), question, ask)
  const latest = session.listings?.at(-1)
  const last = latest?.homeId === h.id ? (latest.question ?? "") : ""
  const { items: inventory } = useCatalog()
  const proposal = !h.lease && refine(last, h, filters, inventory)
  function answer(text: string) {
    recall.reset()
    if (prep.handle(text)) return
    const proposed = !h.lease && refine(text, h, filters, inventory)
    const previousHome = inventory.find((item) => item.id === previous?.homeId)
    const reply = listingAnswer(
      text,
      h,
      h.lease ? undefined : (previousHome ?? other),
      filters,
      priority,
      tr("hu", "en") === "en"
    )
    add({
      area: h.area,
      homeId: h.id,
      question: text,
      reply: proposed
        ? (proposed.count
            ? proposed.count + tr(" találat")
            : tr("Jelenleg nincs találat", "No matches right now")) +
          " · " +
          labels(proposed.next)
            .map(([, s]) => tr(s))
            .join(" · ")
        : reply,
    })
  }
  const previous = session.listings
    ?.slice()
    .reverse()
    .find((m) => m.homeId && m.homeId !== h.id)
  const suggested =
    previous?.question &&
    !refine(previous.question, h, filters, inventory) &&
    previous.question.length < 45
      ? previous.question
      : h.kind === "Lakás"
        ? "Van lift?"
        : "Van garázs?"
  return (
    <div className="qa">
      {prep.dialog}
      {!h.lease && (
        <button
          type="button"
          className="chip"
          onClick={() => prep.open("offer")}
        >
          {tr("Vételi ajánlat", "Written offer")}
        </button>
      )}
      {proposal && (
        <button className="chip" onClick={() => search(proposal.next)}>
          {tr("Keresés megnyitása")} <ArrowRight size={14} />
        </button>
      )}
      {(h.lease
        ? [
            "Mennyi a kaució?",
            h.layout ? "Milyen az alaprajz?" : "Hozhatok kisállatot?",
            "Mikor költözhetek?",
          ]
        : [
            last === suggested ? "Milyen a fűtés?" : suggested,
            ...(h.layout && last !== "Milyen az alaprajz?"
              ? ["Milyen az alaprajz?"]
              : []),
            refine("Mutass olcsóbbat", h, filters, inventory)?.count &&
            !proposal
              ? "Mutass olcsóbbat"
              : "Mire kérdezzek rá?",
          ]
      )
        .filter((s, i, all) => all.indexOf(s) === i)
        .map((s) => (
          <button
            type="button"
            className="chip"
            key={s}
            onClick={() => answer(tr(s))}
          >
            {tr(s)}
          </button>
        ))}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (question.trim()) {
            answer(question.trim())
            ask("")
          }
        }}
      >
        <input
          aria-label={tr("Kérdés Leának")}
          placeholder={tr("Kérdezz Leától...")}
          maxLength={500}
          value={question}
          onKeyDown={recall.onKeyDown}
          onChange={(e) => {
            recall.reset()
            ask(e.target.value)
          }}
        />
        <button
          type="submit"
          className="circle"
          aria-label={tr("Kérdés küldése")}
          disabled={!question.trim()}
        >
          <ArrowUp />
        </button>
      </form>
    </div>
  )
}

export function Comparison({
  homes,
  initial,
  filters,
  priority,
  close,
  open,
}: {
  homes: Home[]
  initial: [Home, Home]
  filters: Filters
  priority: Priority
  close: () => void
  open: Context["open"]
}) {
  const tr = useCopy()

  const [[a, b], choose] = useState(initial)
  const display = (v: ReactNode) => (typeof v === "string" ? tr(v) : v)
  type Row = [string, (h: Home) => ReactNode]
  const terms: Row[] = a.lease
    ? [
        [
          "Kaució",
          (h) => money(depositAmount(h)) + " (" + h.lease!.deposit + " hó)",
        ],
        [
          "Első lakbér és kaució",
          (h) => money(rentAmount(h) + depositAmount(h)),
        ],
        ["Minimum időtartam", (h) => h.lease!.months + " hónap"],
        ["Bútorozottság", (h) => h.lease!.furnished],
        ["Kisállat", (h) => (h.lease!.pets ? "Hozható" : "Nem hozható")],
        ["Közös költség", (h) => money(h.common)],
        ["Becsült rezsi", (h) => money(h.utilities)],
      ]
    : []
  const rows: Row[] = [
    [a.lease ? "Lakbér" : "Irányár", homePrice],
    ...terms,
    [
      "Havi kiadás",
      (h) =>
        h.custom && !h.lease ? tr("Nincs adat", "Unknown") : money(cost(h)),
    ],
    ["Alapterület", (h) => h.size + " m²"],
    ["Szobák", (h) => h.rooms],
    [
      a.lease ? "Lakbér/m²" : "Négyzetméterár",
      (h) => money(perMeter(h)) + "/m²",
    ],
    ["Állapot", (h) => h.details.condition || "—"],
    ["Építés éve", (h) => h.details.built || "—"],
    ["Fűtés", (h) => h.details.heating || "—"],
    ["Energetika", (h) => h.details.energy || "—"],
    ["Parkolás", (h) => h.details.parking || "—"],
    ["Költözhető", (h) => h.details.available],
    ["Erkély", (h) => (h.balcony ? h.balcony + " m²" : "—")],
    ["Lift", (h) => (h.lift === undefined ? "—" : h.lift ? "Van" : "Nincs")],
    [
      "Galéria",
      (h) => (h.gallery === undefined ? "—" : h.gallery ? "Van" : "Nincs"),
    ],
    [
      "Földszinti háló",
      (h) =>
        h.groundBedroom === undefined ? "—" : h.groundBedroom ? "Van" : "Nincs",
    ],
    ["Kert", (h) => (h.gardenSize ? h.gardenSize + " m²" : "—")],
    ["Telek", (h) => (h.plot ? h.plot + " m²" : "—")],
    ["Garázs", (h) => (h.garage ? h.garage + " beálló" : "—")],
    ["Metró gyalog", (h) => (h.metro ? h.metro + " perc" : "—")],
  ]
  const checks = labels(filters)
  return (
    <Modal title={tr("Összehasonlítás")} wide onClose={close}>
      <div className="compare">
        <div className="duo">
          {[a, b].map((h, i) => (
            <div key={i}>
              <button onClick={() => open(h)}>
                <Image
                  width={432}
                  height={324}
                  unoptimized
                  src={homePhoto(h, 0)}
                  alt={(h.area || h.city) + tr(" megnyitása")}
                />
              </button>
              <select
                aria-label={
                  i === 0 ? tr("Első ingatlan") : tr("Második ingatlan")
                }
                value={h.id}
                onChange={(e) => {
                  const pick = homes.find((x) => x.id === e.target.value)!
                  choose(i === 0 ? [pick, b] : [a, pick])
                }}
              >
                {homes.map((x) => (
                  <option
                    key={x.id}
                    value={x.id}
                    disabled={x.id === (i === 0 ? b : a).id}
                  >
                    {x.area || x.city}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <div className="report">
          <Orb size={34} />
          <div>
            <b>
              Lea · {a.area || a.city} {tr("és")} {b.area || b.city}
            </b>
            <p>
              {tr(tradeoff(a, b, filters, priority), englishComparison(a, b))}
            </p>
          </div>
        </div>
        <MonthlyComparison a={a} b={b} />
        {checks.length > 0 && (
          <div className="match-rows">
            {checks.map(([key, label]) => (
              <div className="metric" key={key}>
                <span>{tr(label)}</span>
                {[a, b].map((h) => {
                  const c = criteria(h, filters).find((x) => x.key === key)!
                  return (
                    <b key={h.id}>
                      {c.met ? (
                        <>
                          <Check />
                          {tr("Igen")}
                        </>
                      ) : c.unknown ? (
                        "Nincs adat"
                      ) : (
                        <>
                          <X />
                          {tr("Nem")}
                        </>
                      )}
                    </b>
                  )
                })}
              </div>
            ))}
          </div>
        )}
        {rows
          .filter(([, value]) => value(a) !== "—" || value(b) !== "—")
          .map(([label, value]) => (
            <div className="metric" key={label}>
              <span>{tr(label)}</span>
              <b>{display(value(a))}</b>
              <b>{display(value(b))}</b>
            </div>
          ))}
        <p className="note mt-3">
          {a.lease
            ? tr(
                "A havi kiadás a lakbért, a rezsit és a közös költséget tartalmazza.",
                "Monthly costs include rent, utilities and building charges."
              )
            : tr(
                "A havi kiadás a rezsit és a közös költséget tartalmazza.",
                "Monthly costs include utilities and building charges."
              )}{" "}
          {tr(
            "A vonal hiányzó vagy nem alkalmazható adatot jelöl.",
            "A dash means unavailable or not applicable."
          )}
        </p>
        <div className="duo mt-4">
          {[a, b].map((h) => (
            <Button
              variant="outline"
              className="action"
              key={h.id}
              onClick={() => open(h)}
            >
              {h.area || h.city}
              <ArrowRight />
            </Button>
          ))}
        </div>
      </div>
    </Modal>
  )
}

export function BrowseLea({
  filters,
  priority,
  open,

  guide,
  favorites,
  context,
  expanded,
  onExpand,
  children,
}: Context & {
  guide: (f: Filters, p: Priority) => void
  expanded: boolean
  onExpand?: (visible: boolean) => void
  context?: string
  favorites?: Home[]
  children: ReactNode
}) {
  const tr = useCopy()

  const top = favorites?.[0]
  const other = favorites?.[1]
  return (
    <BrowsePanel expanded={expanded} onExpand={onExpand}>
      {favorites ? (
        <div className="saved-insight stack">
          {context && <p>{context}</p>}
          {top ? (
            <>
              <p>
                {matches(top, filters)
                  ? tr("Az igényeid alapján ezzel kezdeném.")
                  : "Egyik mentett otthon sem felel meg minden feltételnek. Nézzük meg, mi hiányzik."}
              </p>
              <button
                type="button"
                className="other-home"
                onClick={() => open(top)}
              >
                <Image
                  unoptimized
                  src={homePhoto(top, 0)}
                  alt=""
                  width={56}
                  height={42}
                />
                <span>
                  <strong>
                    {top.area || top.city} · {tr(homePrice(top))}
                  </strong>
                  <small>
                    {top.size} m² · {top.rooms} {tr("szoba")}
                  </small>
                </span>
                <ChevronRight size={16} />
              </button>
              <p>{verdict(top, filters, priority)}</p>
              {other && (
                <p>
                  Összevetettem a másik mentett otthonoddal is ({other.area}
                  ).{" "}
                  {tr(
                    tradeoff(top, other, filters, priority),
                    englishComparison(top, other)
                  )}
                </p>
              )}
            </>
          ) : (
            <p>
              {tr(
                "Ha elmentesz pár otthont, itt összevetem az árukat, a méretüket és a havi kiadásokat.",
                "Save a few homes and I’ll compare their prices, size and monthly costs here."
              )}
            </p>
          )}
          <button
            type="button"
            className="inline"
            onClick={() => guide(filters, priority)}
          >
            {tr("Keressünk együtt")} <ArrowRight />
          </button>
        </div>
      ) : (
        children
      )}
    </BrowsePanel>
  )
}
export function BrowsePanel({
  expanded,
  onExpand,
  children,
}: {
  expanded: boolean
  onExpand?: (visible: boolean) => void
  children: ReactNode
}) {
  const [visible, setVisible] = useState(expanded)
  function toggle(value: boolean) {
    setVisible(value)
    onExpand?.(value)
  }
  return (
    <LeaPanel>
      <div
        className="lea-card"
        data-open={visible}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            toggle(false)
          }
        }}
      >
        <LeaHeader expanded={visible} onToggle={toggle} />
        <div className="lea-body">{children}</div>
      </div>
    </LeaPanel>
  )
}
