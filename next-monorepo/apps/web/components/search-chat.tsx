import { useCopy } from "./language"
import { useState, type ReactNode } from "react"
import { ArrowLeft, Sparkles } from "lucide-react"
import { money, perMeter, price, priceDrop, type Home } from "@/lib/homes"
import {
  labels,
  matches,
  normalize,
  parse,
  searchNotice,
  rentalQuery,
  withKind,
  type Filters,
} from "@/lib/search"
import {
  monthly,
  priorities,
  rank,
  readPriority,
  relax,
  type Priority,
} from "@/lib/lea"
import { listingAnswer } from "@/lib/listing-answer"
import {
  ConversationLog,
  messageHistory,
  type Conversation,
  type ListingMessage,
} from "./conversation"
import { LeaInput } from "./lea-input"

function summary(items: Home[], q: string, priority?: Priority) {
  const count = items.length + " találat. "
  const first = items[0]
  if (!first) return "Nincs találat ezekkel a feltételekkel."
  if (/atlag|negyzetmeterar|m².ar/.test(q)) {
    const average = (fn: (h: Home) => number) =>
      items.reduce((sum, h) => sum + fn(h), 0) / items.length
    return (
      count +
      "Az átlagos hirdetési ár " +
      price(Math.round(average((h) => h.price) * 100) / 100) +
      ", az átlagos négyzetméterár " +
      money(average(perMeter)) +
      "/m²."
    )
  }
  if (parse(q).reduced) {
    const best = items.reduce((a, b) => (priceDrop(a) >= priceDrop(b) ? a : b))
    return (
      count +
      "A legnagyobb árcsökkenés " +
      price(priceDrop(best)) +
      " (" +
      best.area +
      "). Az új irányár " +
      price(best.price) +
      "."
    )
  }
  const by = priority ?? priorities[1]
  const best = items.reduce((a, b) => (rank(a, by) <= rank(b, by) ? a : b))
  if (by === priorities[4] && !best.metro)
    return count + "A metró távolságáról nincs adat a találatoknál."
  const detail =
    by === priorities[2]
      ? "A legalacsonyabb becsült havi kiadás " + money(monthly(best))
      : by === priorities[3]
        ? "A legnagyobb alapterület " + best.size + " m²"
        : by === priorities[4] && best.metro
          ? "A legrövidebb séta a metróig " + best.metro + " perc"
          : "A legalacsonyabb hirdetési ár " + price(best.price)
  return count + detail + " (" + best.area + ")."
}

export function SearchChat({
  onRent,
  session,
  add,
  guided,
  guide,
  filters,
  priority,
  change,
  items,
  children,
}: {
  onRent: (q: string) => void
  session: Conversation
  add: (message: ListingMessage) => void
  guided: boolean
  guide: (enabled: boolean) => void
  filters: Filters
  priority: Priority
  change: (filters: Filters, p: Priority) => void
  items: Home[]
  children: ReactNode
}) {
  const tr = useCopy()

  const [draft, write] = useState("")
  function send(question: string) {
    write("")
    if (rentalQuery(question)) return onRent(question)
    const q = normalize(question)
    function answer(reply: string, h?: Home) {
      add({ question, reply, homeId: h?.id ?? "", area: h?.area ?? "" })
    }
    const notice = searchNotice(question)
    if (notice) return answer(notice + " A keresésed nem változott.")
    const recent = session.listings
      ?.slice()
      .reverse()
      .filter((m) => m.homeId)
    const last = items.find((h) => h.id === recent?.[0]?.homeId)
    const stats =
      /melyiknel|atlag|talalat|legolcsobb|legnagyobb|legkedvezobb|negyzetmeterar/.test(
        q
      )
    if (
      last &&
      !stats &&
      !/^(mutass|keress|szeretnek|csak )/.test(q) &&
      /[?]$|^(van |milyen |mekkora |mennyibe |mennyi |mikor |hany |ebben |ott |es a )/.test(
        q
      )
    ) {
      const other = recent?.find((m) => m.homeId !== last.id)
      return answer(
        listingAnswer(
          question,
          last,
          items.find((h) => h.id === other?.homeId),
          filters,
          priority
        ),
        last
      )
    }
    const patch = parse(question)
    const order = readPriority(question)
    const reset = /^(osszes hirdetes|mutass mindent|szurok torlese)$/.test(q)
    const fields = labels(patch)
    if (!reset && !fields.length && !stats && !order)
      return answer(
        "Írj helyet, keretet vagy szobaszámot, vagy kérdezz rá a találatok átlagárára."
      )
    const next = reset
      ? {}
      : { ...(patch.kind ? withKind(filters, patch.kind) : filters), ...patch }
    if (patch.max !== undefined && !patch.strict) delete next.strict
    const results = items.filter((h) => matches(h, next))
    if (reset || fields.length || order)
      change(next, reset ? priorities[0] : (order ?? priority))
    const alternative = !results.length && relax(next, items)
    const intro = reset
      ? "Töröltem a szűrőket. "
      : fields.length
        ? fields.map(([, label]) => label).join(" · ") + ". "
        : ""
    answer(
      intro +
        summary(results, q, order) +
        (alternative
          ? " Ha elhagyod a „" +
            alternative.label +
            "” feltételt, " +
            alternative.count +
            " találat marad."
          : "")
    )
  }

  return (
    <>
      <button
        className="chat-guide-switch inline"
        type="button"
        aria-expanded={guided}
        aria-controls="lea-helper"
        onClick={() => guide(!guided)}
      >
        {guided ? (
          <>
            <ArrowLeft size={16} />
            {tr("Vissza a beszélgetéshez")}
          </>
        ) : (
          <>
            <Sparkles size={16} />
            {tr("Segíts választani")}
          </>
        )}
      </button>
      {guided ? (
        children
      ) : (
        <section
          id="lea-helper"
          className="guide-chat free-chat"
          aria-label={tr("Beszélgetés Leával")}
        >
          <ConversationLog session={session} full />
          <LeaInput
            history={messageHistory(session)}
            value={draft}
            onChange={write}
            send={send}
            placeholder={tr("Kérdezz vagy pontosíts…")}
          />
          <div className="guide-tools">
            <span className="sample-note">{tr("Mintaadatok")}</span>
          </div>
        </section>
      )}
    </>
  )
}
