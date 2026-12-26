import { useRef, useState, type ReactNode } from "react"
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
import { type Home, homes, price, photo, money, perMeter } from "@/lib/homes"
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
  type ListingMessage,
  type Conversation,
} from "./conversation"
import { Orb } from "./brand"

export function LeaHeader({
  expanded,
  onToggle,
  label = "Segíts választani",
}: {
  expanded: boolean
  onToggle: (open: boolean) => void
  label?: string
}) {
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
        {expanded ? "Bezárás" : label}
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
  compare: (h: Home, other: Home) => void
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
  const { intro, strength, caution } = story(h, filters, priority)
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
          <b>Ami mellette szól</b>
          {line(strength, intro.length)}
        </p>
      </div>
      <div>
        <CircleAlert />
        <p>
          <b>Amire figyelnék</b>
          {line(caution, intro.length + strength.length)}
        </p>
      </div>
      {!done && (
        <button className="skip" onClick={finish}>
          Teljes szöveg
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
  const prompt = !dismissed ? sharedPreference(saved, filters) : undefined
  const brief = labels(filters)
  const other = baseline(h, items, saved, recent, filters, priority)
  function action(fn: () => void) {
    expand(false)
    fn()
  }
  function content() {
    return (
      <aside aria-label="Lea" className="assistant stack lea">
        <LeaHeader expanded={expanded} onToggle={mobile} />
        <div className="reading-body" ref={reading}>
          <ConversationLog session={session} currentHome={h.id} />
          <p className="chat-home">
            {h.area} · {price(h.price)}
          </p>
          <LeaPause at={opened} label="Ár és környék összevetése" reserve>
            <Reading h={h} filters={filters} priority={priority} />
          </LeaPause>
          <div className="lea-data">
            {brief.length > 0 && (
              <details className="check-list">
                <summary>
                  {criteria(h, filters).filter((c) => c.met).length} /{" "}
                  {brief.length} feltétel teljesül
                </summary>
                <Criteria h={h} filters={filters} />
              </details>
            )}
            <MarketFacts h={h} open={(x) => action(() => open(x))} />
            <div className="monthly-line line">
              <span>Havi kiadás</span>
              <strong>{money(cost(h))}</strong>
            </div>
          </div>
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
                src={photo(other.home.photos[0]!)}
              />
              <span>
                <small>{other.source}</small>
                <strong>
                  {other.home.area} · {price(other.home.price)}
                </strong>
              </span>
              <ChevronRight size={16} />
            </button>
            <p>{tradeoff(h, other.home, filters, priority)}</p>
            <Button
              className="compare-action action"
              variant="outline"
              onClick={() => action(() => compare(h, other.home))}
            >
              <ArrowLeftRight />
              Összehasonlítás
            </Button>
          </div>
          {prompt && (
            <div className="pattern">
              <p>{prompt.question}</p>
              <div className="controls">
                <button
                  className="chip"
                  onClick={() => action(() => search(prompt.next))}
                >
                  Igen, {prompt.count} találat
                </button>
                <button className="textlink" onClick={() => dismiss(true)}>
                  Most nem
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
          other={other.home}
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
  return (
    <ul>
      {criteria(h, filters).map((c) => (
        <li key={c.key}>
          {c.met ? <Check /> : c.unknown ? <Minus /> : <X />}
          {c.label}
          <span>{c.met ? "Igen" : c.unknown ? "Nincs adat" : "Nem"}</span>
        </li>
      ))}
    </ul>
  )
}

function MarketFacts({ h, open }: { h: Home; open: Context["open"] }) {
  const { peers, avg } = market(h)
  const unit = perMeter(h)
  return (
    <details className="market-info">
      <summary>Négyzetméterárak a mintában</summary>
      {(
        [
          ["Ez az ingatlan", unit],
          ["Mintaátlag", avg],
        ] as const
      ).map(([label, n]) => (
        <div className="stat" key={label}>
          <div className="line">
            {label}
            <b>{money(n)}/m²</b>
          </div>
          <div>
            <i style={{ width: (100 * n) / Math.max(unit, avg) + "%" }} />
          </div>
        </div>
      ))}
      <p className="note mt-3">
        {peers.length} másik {h.kind.toLowerCase()} a mintában
      </p>
      {peers.map((p) => (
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
  other: Home
  filters: Filters
  priority: Priority
}) {
  const [question, ask] = useState("")
  const latest = session.listings?.at(-1)
  const last = latest?.homeId === h.id ? (latest.question ?? "") : ""
  const proposal = refine(last, h, filters)
  function answer(text: string) {
    const proposed = refine(text, h, filters)
    const previousHome = homes.find((item) => item.id === previous?.homeId)
    const reply = listingAnswer(
      text,
      h,
      previousHome ?? other,
      filters,
      priority
    )
    add({
      area: h.area,
      homeId: h.id,
      question: text,
      reply: proposed
        ? (proposed.count
            ? proposed.count + " találat"
            : "Jelenleg nincs találat") +
          " · " +
          labels(proposed.next)
            .map(([, s]) => s)
            .join(" · ")
        : reply,
    })
  }
  const previous = session.listings
    ?.slice()
    .reverse()
    .find((m) => m.homeId !== h.id)
  const suggested =
    previous?.question &&
    !refine(previous.question, h, filters) &&
    previous.question.length < 45
      ? previous.question
      : h.kind === "Lakás"
        ? "Van lift?"
        : "Van garázs?"
  return (
    <div className="qa">
      {proposal && (
        <button className="chip" onClick={() => search(proposal.next)}>
          Keresés megnyitása <ArrowRight size={14} />
        </button>
      )}
      {[
        last === suggested ? "Milyen a fűtés?" : suggested,
        refine("Mutass olcsóbbat", h, filters)?.count && !proposal
          ? "Mutass olcsóbbat"
          : "Mire kérdezzek rá?",
      ]
        .filter((s, i, all) => all.indexOf(s) === i)
        .map((s) => (
          <button
            type="button"
            className="chip"
            key={s}
            onClick={() => answer(s)}
          >
            {s}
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
          aria-label="Kérdés Leának"
          placeholder="Kérdezz Leától..."
          maxLength={170}
          value={question}
          onChange={(e) => ask(e.target.value)}
        />
        <button
          type="submit"
          className="circle"
          aria-label="Kérdés küldése"
          disabled={!question.trim()}
        >
          <ArrowUp />
        </button>
      </form>
    </div>
  )
}

export function Comparison({
  initial,
  filters,
  priority,
  close,
  open,
}: {
  initial: [Home, Home]
  filters: Filters
  priority: Priority
  close: () => void
  open: Context["open"]
}) {
  const [[a, b], choose] = useState(initial)
  const rows: [string, (h: Home) => ReactNode][] = [
    ["Irányár", (h) => price(h.price)],
    ["Havi kiadás", (h) => money(cost(h))],
    ["Alapterület", (h) => h.size + " m²"],
    ["Szobák", (h) => h.rooms],
    ["Négyzetméterár", (h) => money(perMeter(h)) + "/m²"],
    ["Állapot", (h) => h.details.condition],
    ["Építés éve", (h) => String(h.details.built)],
    ["Fűtés", (h) => h.details.heating],
    ["Energetika", (h) => h.details.energy],
    ["Parkolás", (h) => h.details.parking],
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
    <Modal title="Összehasonlítás" wide onClose={close}>
      <div className="compare">
        <div className="duo">
          {[a, b].map((h, i) => (
            <div key={i}>
              <button onClick={() => open(h)}>
                <Image
                  width={432}
                  height={324}
                  unoptimized
                  src={photo(h.photos[0]!)}
                  alt={h.area + " megnyitása"}
                />
              </button>
              <select
                aria-label={i === 0 ? "Első ingatlan" : "Második ingatlan"}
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
                    disabled={x === (i === 0 ? b : a)}
                  >
                    {x.area}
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
              Lea · {a.area} és {b.area}
            </b>
            <p>{tradeoff(a, b, filters, priority)}</p>
          </div>
        </div>
        {checks.length > 0 && (
          <div className="match-rows">
            {checks.map(([key, label]) => (
              <div className="metric" key={key}>
                <span>{label}</span>
                {[a, b].map((h) => {
                  const c = criteria(h, filters).find((x) => x.key === key)!
                  return (
                    <b key={h.id}>
                      {c.met ? (
                        <>
                          <Check />
                          Igen
                        </>
                      ) : c.unknown ? (
                        "Nincs adat"
                      ) : (
                        <>
                          <X />
                          Nem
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
              <span>{label}</span>
              <b>{value(a)}</b>
              <b>{value(b)}</b>
            </div>
          ))}
        <p className="note mt-3">
          A havi kiadás a rezsit és a közös költséget tartalmazza. A vonal
          hiányzó vagy nem alkalmazható adatot jelöl.
        </p>
        <div className="duo mt-4">
          {[a, b].map((h) => (
            <Button
              variant="outline"
              className="action"
              key={h.id}
              onClick={() => open(h)}
            >
              {h.area}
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
  const [visible, setVisible] = useState(expanded)
  function toggle(value: boolean) {
    setVisible(value)
    onExpand?.(value)
  }
  const top = favorites?.[0]
  const other = favorites?.[1]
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
        <div className="lea-body">
          {favorites ? (
            <div className="saved-insight stack">
              {context && <p>{context}</p>}
              {top ? (
                <>
                  <p>
                    {matches(top, filters)
                      ? "Az igényeid alapján ezzel kezdeném."
                      : "Egyik mentett otthon sem felel meg minden feltételnek. Nézzük meg, mi hiányzik."}
                  </p>
                  <button
                    type="button"
                    className="other-home"
                    onClick={() => open(top)}
                  >
                    <Image
                      unoptimized
                      src={photo(top.photos[0]!)}
                      alt=""
                      width={56}
                      height={42}
                    />
                    <span>
                      <strong>
                        {top.area} · {price(top.price)}
                      </strong>
                      <small>
                        {top.size} m² · {top.rooms} szoba
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                  <p>{verdict(top, filters, priority)}</p>
                  {other && (
                    <p>
                      Összehasonlítottam a másik kedvenceddel is ({other.area}).{" "}
                      {tradeoff(top, other, filters, priority)}
                    </p>
                  )}
                </>
              ) : (
                <p>
                  Ha elmentesz pár otthont a szívvel, itt összevetem az árukat,
                  a méretüket és a havi kiadásokat.
                </p>
              )}
              <button
                type="button"
                className="inline"
                onClick={() => guide(filters, priority)}
              >
                Keressünk együtt <ArrowRight />
              </button>
            </div>
          ) : (
            children
          )}
        </div>
      </div>
    </LeaPanel>
  )
}
