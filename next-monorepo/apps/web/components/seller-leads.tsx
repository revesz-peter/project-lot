import { useCopy } from "./language"
import { AppointmentCalendar } from "./appointments"
import { useState, useRef, useEffect } from "react"
import { LeaPause } from "./tile-field"
import { normalize } from "@/lib/search"
import {
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  ChevronDown,
  Inbox,
  Search,
  Sparkles,
  X,
} from "lucide-react"
import { useStored } from "@/lib/account-store"
import { activity, contacts, stages, total, type Ad } from "@/lib/seller"

const enquiries = [
  [
    "Ma, 10:42",
    "Szia! Mikor tudnám megnézni az ingatlant? Nekem hétköznap délután öt után lenne a legjobb.",
    "Szia! Melyik két délután lenne jó neked a héten? Egyeztessünk egy időpontot öt után.",
  ],
  [
    "Ma, 8:05",
    "Jó napot! A havi rezsiről szeretnék érdeklődni. Mennyivel érdemes számolni télen?",
    "Köszönöm a kérdést! Előkeresem a téli számlákat, és megírom az átlagot.",
  ],
  [
    "Tegnap, 17:20",
    "Köszönöm a választ! Mikortól lehetne költözni?",
    "Mikor szeretnétek költözni? Megnézem, hogyan tudnánk összehangolni az átadást.",
  ],
  [
    "Tegnap, 9:15",
    "A szombat délelőtt nekünk is megfelelő. Köszönjük!",
    "Szuper! Indulás előtt kérlek, jelezzetek itt üzenetben.",
  ],
  [
    "3 napja",
    "A hirdetésben szereplő bútorok is benne vannak az árban?",
    "Melyik bútorokra gondoltál? Szívesen egyeztetek róla.",
  ],
  [
    "5 napja",
    "Köszönjük a bejárást! Szeretnénk írásos ajánlatot tenni.",
    "Köszönöm! Kérlek, küldjétek el az ajánlatotokat és a tervezett időzítést.",
  ],
  [
    "1 hete",
    "Van lehetőség újra megnézni a párommal?",
    "Persze! Melyik nap lenne jó mindkettőtöknek?",
  ],
  [
    "2 hete",
    "Köszönöm a segítséget, végül másik ingatlant választottunk.",
    "Köszönöm, hogy jelezted! Sok örömet az új otthonotokban.",
  ],
] as const
const initialStage = [0, 0, 1, 2, 1, 3, 2, 4]
type RecordData = { stage: string; replies?: string[]; visit?: string }
type Records = Record<string, string | RecordData>
export function useInquiries(storage: string, ad: Ad) {
  const [records, save] = useStored<Records>(storage + ":" + ad.id, {})
  const rows = contacts
    .slice(0, total(activity(ad, 3).slice(-30)))
    .map((name, i) => {
      const prior = records[name]
      const data: RecordData =
        typeof prior === "string"
          ? { stage: prior }
          : (prior ?? { stage: stages[initialStage[i]!]! })
      const [time, message, suggestion] = enquiries[i]!
      return {
        name,
        data,
        time,
        message,
        suggestion,
        initials: name
          .split(" ")
          .map((w) => w[0])
          .join(""),
      }
    })
  function update(name: string, value: RecordData) {
    return save({ ...records, [name]: value })
  }
  return { rows, update }
}
type Inquiries = ReturnType<typeof useInquiries>
type Contact = Inquiries["rows"][number]
function Conversation({
  contact,
  update,
  back,
  book,
}: {
  book: (name: string) => void
  contact: Contact
  update: Inquiries["update"]
  back: () => void
}) {
  const tr = useCopy()

  const { name, data, time, message, suggestion, initials } = contact
  const thread = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight
  }, [data.replies?.length])
  const [suggestedAt, suggest] = useState<number>()
  const [reply, write] = useState("")

  return (
    <article className="lead-detail" aria-label={name}>
      <div className="lead-title">
        <button
          className="lead-back"
          aria-label={tr("Vissza a megkeresésekhez")}
          onClick={back}
        >
          <ArrowLeft size={18} />
        </button>
        <span className="lead-avatar">{initials}</span>
        <h3>{name}</h3>
        <label className="lead-stage">
          {data.stage}
          <ChevronDown size={14} />
          <select
            aria-label={name + tr(" állapota")}
            value={data.stage}
            onChange={(e) => update(name, { ...data, stage: e.target.value })}
          >
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div ref={thread} className="lead-thread">
        <small>{time}</small>
        <p>{message}</p>
        {data.replies?.map((text, i) => (
          <p key={i} className="lead-sent">
            {text}
          </p>
        ))}
      </div>
      <div className="lead-actions">
        <button onClick={() => book(name)}>
          <CalendarDays size={16} /> {tr("Egyeztetett időpont rögzítése")}
        </button>
        {data.visit && (
          <small>
            {tr("Korábban rögzítve ·")}{" "}
            {new Date(data.visit).toLocaleString("hu-HU")}
          </small>
        )}
        {!reply && !data.replies?.length && (
          <button
            onClick={() => {
              suggest(Date.now())
              write(suggestion)
            }}
          >
            <Sparkles size={16} />
            {tr("Lea válaszjavaslata")}
          </button>
        )}
      </div>
      <LeaPause
        key={suggestedAt}
        at={suggestedAt}
        label={tr("Válasz megfogalmazása…")}
      >
        <form
          className="lead-composer"
          onSubmit={(e) => {
            e.preventDefault()
            if (!reply.trim()) return
            if (
              update(name, {
                ...data,
                stage: data.stage === "Új" ? "Kapcsolatban" : data.stage,
                replies: [...(data.replies ?? []), reply.trim()],
              })
            )
              write("")
          }}
        >
          <textarea
            rows={2}
            maxLength={1200}
            aria-label={tr("Válasz")}
            placeholder={tr("Válasz írása…")}
            value={reply}
            onChange={(e) => write(e.target.value)}
          />
          <button
            className="circle"
            aria-label={tr("Válasz küldése a demóban")}
            disabled={!reply.trim()}
          >
            <ArrowUp size={18} />
          </button>
        </form>
      </LeaPause>
      <small className="lead-demo">
        A válasz és az időpont csak a demóban látható.
      </small>
    </article>
  )
}

export function Leads({
  rows,
  update,
  homeId,
  property,
}: Inquiries & { homeId: string; property: string }) {
  const tr = useCopy()

  const [messages, show] = useState(false)
  const [initialName, prefill] = useState("")
  return (
    <>
      <div className="sales-switch booking-switch">
        <button aria-pressed={!messages} onClick={() => show(false)}>
          <CalendarDays size={15} />
          {tr("Naptár")}
        </button>
        <button aria-pressed={messages} onClick={() => show(true)}>
          <Inbox size={15} />
          {tr("Üzenetek ·")} {rows.length}
        </button>
      </div>
      {messages ? (
        <InboxView
          rows={rows}
          update={update}
          book={(name) => {
            prefill(name)
            show(false)
          }}
        />
      ) : (
        <AppointmentCalendar
          homeId={homeId}
          property={property}
          names={rows.map((r) => r.name)}
          initialName={initialName}
          onBooked={(name, visit) => {
            prefill("")
            const contact = rows.find((r) => r.name === name)
            if (contact && ["Új", "Kapcsolatban"].includes(contact.data.stage))
              update(name, {
                ...contact.data,
                stage: visit ? "Megtekintés" : "Kapcsolatban",
              })
          }}
        />
      )}
    </>
  )
}

function InboxView({
  rows,
  update,
  book,
}: Inquiries & { book: (name: string) => void }) {
  const tr = useCopy()

  const [filter, apply] = useState("")
  const [query, search] = useState("")
  const [selected, open] = useState("")
  const queryWords = normalize(query.trim()).split(/\s+/)
  const matches = rows.filter(
    ({ name, message, data }) =>
      (!filter || data.stage === filter) &&
      queryWords.every((q) =>
        normalize([name, message, ...(data.replies ?? [])].join(" "))
          .split(/\s+/)
          .some((word) => word.startsWith(q))
      )
  )
  const contact = matches.find((r) => r.name === selected) ?? matches[0]
  if (!rows.length)
    return (
      <section className="sales-panel sales-empty">
        <Inbox className="mx-auto mb-4" />
        <h2>{tr("Még nincs megkeresés")}</h2>
        <p>Itt jelennek majd meg az érdeklődők üzenetei.</p>
      </section>
    )
  return (
    <section className="lead-inbox" data-open={!!selected && !!contact}>
      <div className="lead-tools">
        <label>
          <Search size={17} />
          <input
            aria-label={tr("Keresés a megkeresésekben")}
            placeholder={tr("Név vagy üzenet")}
            value={query}
            onChange={(e) => {
              search(e.target.value)
              open("")
            }}
          />
          {query && (
            <button
              aria-label={tr("Keresés törlése")}
              onClick={() => search("")}
            >
              <X size={15} />
            </button>
          )}
        </label>
        <div className="lead-filters">
          {["", ...stages].map((stage) => (
            <button
              key={stage}
              aria-pressed={stage === filter}
              onClick={() => {
                apply(stage)
                open("")
              }}
            >
              {stage || tr("Mind")}{" "}
              <span>
                {rows.filter((r) => !stage || r.data.stage === stage).length}
              </span>
            </button>
          ))}
        </div>
      </div>
      {contact ? (
        <div className="lead-split">
          <div className="lead-list" aria-label={tr("Megkeresések")}>
            {matches.map((row) => (
              <button
                key={row.name}
                aria-current={contact === row ? "true" : undefined}
                onClick={() => open(row.name)}
              >
                <span
                  className="lead-avatar"
                  data-new={row.data.stage === "Új"}
                >
                  {row.initials}
                </span>
                <span className="lead-info">
                  <b>{row.name}</b>
                  <span>
                    {row.data.replies?.length
                      ? tr("Te · ") + row.data.replies.at(-1)
                      : row.message}
                  </span>
                  <small>
                    {row.data.stage} · {row.time}
                  </small>
                </span>
              </button>
            ))}
          </div>
          <Conversation
            key={contact.name}
            contact={contact}
            book={book}
            update={(name, value) => {
              const ok = update(name, value)
              if (ok && filter && filter !== value.stage) {
                apply("")
                open(name)
              }
              return ok
            }}
            back={() => open("")}
          />
        </div>
      ) : (
        <div className="sales-empty">
          {tr("Nincs ilyen megkeresés.")}
          <button
            className="chip mx-auto mt-3"
            onClick={() => {
              apply("")
              search("")
            }}
          >
            {tr("Összes megjelenítése")}
          </button>
        </div>
      )}
    </section>
  )
}
