import { refineSearch } from "@/lib/lea-search"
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
import { LeaInput, SearchStarters } from "./lea-input"

function summary(
  items: Home[],
  q: string,
  priority: Priority | undefined,
  tr: ReturnType<typeof useCopy>
) {
  const count =
    items.length +
    tr(" találat. ", items.length === 1 ? " match. " : " matches. ")
  const first = items[0]
  if (!first)
    return tr(
      "Nincs találat ezekkel a feltételekkel.",
      "No listings match these filters."
    )
  if (/atlag|average|negyzetmeterar|m².ar/.test(q)) {
    const average = (fn: (h: Home) => number) =>
      items.reduce((sum, h) => sum + fn(h), 0) / items.length
    return (
      count +
      tr("Az átlagos hirdetési ár ", "Average asking price ") +
      price(Math.round(average((h) => h.price) * 100) / 100) +
      tr(", az átlagos négyzetméterár ", ", average price per m² ") +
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
  if (by === priorities[2] && best.custom)
    return (
      count +
      tr(
        "A havi költségek nincsenek megadva.",
        "No monthly costs are available."
      )
    )
  const detail =
    by === priorities[2]
      ? tr(
          "A legalacsonyabb becsült havi kiadás ",
          "Lowest known monthly cost "
        ) + money(monthly(best))
      : by === priorities[3]
        ? tr("A legnagyobb alapterület ", "Largest floor area ") +
          best.size +
          " m²"
        : by === priorities[4] && best.metro
          ? "A legrövidebb séta a metróig " + best.metro + " perc"
          : tr("A legalacsonyabb hirdetési ár ", "Lowest asking price ") +
            price(best.price)
  return count + detail + " (" + (best.area || best.city) + ")."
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
    if (notice)
      return answer(
        tr(
          "Ezt a feltételt nem tudom szűrni. A keresésed nem változott.",
          "I can’t filter on that yet. Your search is unchanged."
        )
      )
    const recent = session.listings
      ?.slice()
      .reverse()
      .filter((m) => m.homeId)
    const last = items.find((h) => h.id === recent?.[0]?.homeId)
    const stats =
      /melyiknel|atlag|average|cheapest|largest|how many matches|talalat|legolcsobb|legnagyobb|legkedvezobb|negyzetmeterar/.test(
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
          priority,
          tr("hu", "en") === "en"
        ),
        last
      )
    }
    const { next, reset, changed, invalid } = refineSearch(
      question,
      filters,
      false
    )
    const order = readPriority(question)
    if (invalid)
      return answer(
        tr(
          "A megadott határok ellentmondanak egymásnak. A keresésed nem változott.",
          "The limits conflict. Your filters are unchanged."
        )
      )
    if (!changed && !order && !stats)
      return answer(
        tr(
          "Írj helyet, keretet vagy szobaszámot, vagy kérdezz rá a találatok átlagárára.",
          "Tell me a location, budget or room count, or ask about the average price."
        )
      )
    const results = items.filter((h) => matches(h, next))
    if (changed || order)
      change(next, reset ? priorities[0] : (order ?? priority))
    const alternative = !results.length && relax(next, items)
    const active = labels(next)
      .map(([, label]) => tr(label))
      .join(" · ")
    const intro = reset
      ? tr("Töröltem a szűrőket. ", "Filters cleared. ")
      : changed && active
        ? active + ". "
        : ""
    answer(
      intro +
        summary(results, q, order, tr) +
        (alternative
          ? tr(
              " Ha elhagyod a „" +
                alternative.label +
                "” feltételt, " +
                alternative.count +
                " találat marad.",
              " Removing “" +
                tr(alternative.label) +
                "” would give " +
                alternative.count +
                " results."
            )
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
          {session.listings?.length || session.thread?.turns.length ? (
            <ConversationLog session={session} full />
          ) : (
            <SearchStarters send={send} />
          )}
          <LeaInput
            history={messageHistory(session)}
            value={draft}
            onChange={write}
            send={send}
            placeholder={tr("Kérdezz vagy pontosíts…")}
          />
          <div className="guide-tools">
            <span className="sample-note">{tr("A találatok mintákat is tartalmazhatnak.", "Results may include sample homes.")}</span>
          </div>
        </section>
      )}
    </>
  )
}
