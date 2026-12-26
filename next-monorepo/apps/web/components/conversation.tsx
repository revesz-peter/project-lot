import { useEffect, useRef, useState } from "react"
import { LeaPause } from "./tile-field"
import { ChevronDown } from "lucide-react"
import type { Thread } from "./guide"
import type { Priority } from "@/lib/lea"

export type ListingMessage = {
  at?: number
  homeId: string
  area: string
  question?: string
  reply: string
}

export type Conversation = {
  query?: string
  priority?: Priority
  thread?: Thread
  listings?: (ListingMessage & { after: number })[]
  expanded?: boolean
}

// Browser history entries hold only an opaque key. The buyer's words live in
// memory for this page session, shared by a search and the homes opened from it.
export function useConversation() {
  const [id, select] = useState("initial")
  const [sessions, set] = useState<Record<string, Conversation>>({})
  const current = sessions[id] ?? {}
  function begin(session: Conversation = {}) {
    const key = crypto.randomUUID()
    select(key)
    set((prev) => ({ ...prev, [key]: session }))
    return key
  }
  function patch(changes: Partial<Conversation>) {
    set((prev) => ({ ...prev, [id]: { ...prev[id], ...changes } }))
  }
  function add(message: ListingMessage) {
    const at = message.at ?? Date.now()
    set((prev) => {
      const session = prev[id] ?? {}
      const after = session.thread?.turns.length ?? 0
      const listings = [...(session.listings ?? []), { ...message, after, at }]
      return { ...prev, [id]: { ...session, listings } }
    })
  }
  useEffect(() => {
    function restore(event: PopStateEvent) {
      select(event.state?.lea ?? "initial")
    }
    window.addEventListener("popstate", restore)
    return () => window.removeEventListener("popstate", restore)
  }, [])
  return { id, current, begin, patch, add, clear: () => set({}) }
}

type Exchange = {
  at?: number
  area?: string
  buyer?: string
  lea?: string
  buyerFirst?: boolean
}

export function ConversationLog({
  session,
  currentHome,
}: {
  session: Conversation
  currentHome?: string
}) {
  const [expanded, toggle] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const exchanges: Exchange[] = []
  if (session.query) exchanges.push({ buyer: session.query })
  const turns = session.thread?.turns ?? []
  const listings = session.listings ?? []
  let index = 0
  for (let i = 0; i <= turns.length; i++) {
    while (
      index < listings.length &&
      (listings[index]!.after <= i || i === turns.length)
    ) {
      const message = listings[index++]!
      // The active home's opening analysis is already displayed in full.
      if (
        index === listings.length &&
        message.homeId === currentHome &&
        !message.question
      )
        continue
      exchanges.push({
        at: message.question ? message.at : undefined,
        area: message.area,
        buyer: message.question,
        lea: message.reply,
        buyerFirst: true,
      })
    }
    const turn = turns[i]
    if (turn) exchanges.push({ lea: turn.message, buyer: turn.answer })
  }
  const last = exchanges.at(-1)
  useEffect(() => {
    if (expanded && log.current)
      log.current.scrollTop = log.current.scrollHeight
  }, [expanded, exchanges.length])
  if (!last) return null
  return (
    <div className="conversation-log">
      {exchanges.length > 1 && (
        <button
          className="conversation-toggle"
          aria-expanded={expanded}
          type="button"
          onClick={() => toggle(!expanded)}
        >
          Előzmények ({exchanges.length}) <ChevronDown size={14} />
        </button>
      )}
      <div
        ref={log}
        className="chat-messages"
        role="log"
        aria-label="Beszélgetés Leával"
        tabIndex={0}
      >
        {(expanded ? exchanges : [last]).map((item, i) => (
          <div className="chat-entry" key={i}>
            {item.area && <strong>{item.area}</strong>}
            {item.buyerFirst && item.buyer && (
              <p className="chat-buyer">{item.buyer}</p>
            )}
            {item.lea && (expanded || item.buyerFirst) && (
              <LeaPause key={item.at} at={item.at} question={item.buyer}>
                <p>{item.lea}</p>
              </LeaPause>
            )}
            {!item.buyerFirst && item.buyer && (
              <p className="chat-buyer">{item.buyer}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
