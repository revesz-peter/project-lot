import { useCatalogue } from "@/lib/public-catalogue"
import { listingId } from "@/lib/publication"
import { useCopy } from "./language"
import { SharedBoard } from "./shared-board"
import { VisitList } from "./visit-tools"
import { HomeNote } from "./home-note"
import Image from "next/image"
import { useRef, useState, type PointerEvent } from "react"
import {
  ArrowRight,
  GripHorizontal,
  Bookmark,
  MessagesSquare,
  CalendarDays,
  Undo2,
} from "lucide-react"
import { homePrice, homePhoto, type Home } from "@/lib/homes"
import { useBoard, lanes, type Stage, type BoardState } from "@/lib/board"

const icons = [Bookmark, MessagesSquare, CalendarDays]
type Props = {
  homes: Home[]
  board: BoardState
  move: (id: string, stage: Stage) => boolean
  open: (h: Home) => void
  browse: () => void
}
export function Board({ homes, board, move, open, browse }: Props) {
  const tr = useCopy()
  const tips = [
    tr("Ide kerülnek a mentett otthonok.", "Homes you bookmark appear here."),
    tr("Akivel már felvetted a kapcsolatot.", "Homes you’ve enquired about."),
    tr("Amikor már van időpontod.", "Homes with a viewing booked."),
  ]

  const [drag, setDrag] = useState<string>()
  const [hover, over] = useState<Stage>()
  const [last, undo] = useState<{ id: string; stage: Stage; message: string }>()
  const touch = useRef<{ id: string; x: number; y: number }>(null)
  const ids = board.saved.filter((id) => homes.some((h) => h.id === id))
  const stage = (id: string) => board.steps[id] ?? "Mentve"
  function clear() {
    setDrag(undefined)
    over(undefined)
    touch.current = null
  }
  function place(id: string, to: Stage) {
    if (ids.includes(id) && stage(id) !== to && move(id, to)) {
      undo({
        id,
        stage: stage(id),
        message: homes.find((h) => h.id === id)!.area + " · " + to,
      })
    }
    clear()
  }
  function laneAt(e: PointerEvent) {
    return document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-lane]")?.dataset.lane as Stage | undefined
  }
  return (
    <section className="buyer-board" aria-label={tr("Ingatlanok rendezése")}>
      <div className="board-hint" role="status">
        {last && ids.includes(last.id) ? (
          <>
            {last.message}
            <button
              className="inline"
              onClick={() => {
                move(last.id, last.stage)
                undo(undefined)
              }}
            >
              <Undo2 />
              {tr("Visszavonás")}
            </button>
          </>
        ) : (
          <>
            {ids.length
              ? tr(
                  "Húzd át a kártyákat, vagy válassz állapotot a kártya alján.",
                  "Drag cards or use the stage menu on each card."
                )
              : tr("Ments el egy otthont a keresésből, hogy itt követhesd.")}
            <button className="inline" onClick={browse}>
              {tr("Keresés")} <ArrowRight />
            </button>
          </>
        )}
      </div>
      <UnavailableSaves homes={homes} />
      <SharedBoard homes={homes} ids={ids} open={open} />
      <div className="lanes">
        {lanes.map((lane, index) => {
          const Icon = icons[index]!
          const cards = ids.filter((id) => stage(id) === lane)
          return (
            <section
              key={lane}
              className="board-lane"
              data-lane={lane}
              data-hover={hover === lane}
              onDragOver={(e) => {
                if (drag) {
                  e.preventDefault()
                  e.dataTransfer.dropEffect = "move"
                  over(lane)
                }
              }}
              onDrop={(e) => {
                if (drag) {
                  e.preventDefault()
                  place(drag, lane)
                }
              }}
            >
              <h2>
                <Icon size={16} />
                {tr(lane)}
                <small>{cards.length}</small>
              </h2>
              {!cards.length && <p>{tips[index]}</p>}
              {cards.map((id) => {
                const h = homes.find((h) => h.id === id)
                if (!h) return null
                return (
                  <article
                    className="board-card"
                    key={id}
                    draggable
                    data-dragging={drag === id}
                    onDragStart={(e) => {
                      if (
                        e.target instanceof Element &&
                        e.target.closest(".home-note,.visit-list")
                      )
                        return
                      e.dataTransfer.setData("text/plain", id)
                      e.dataTransfer.effectAllowed = "move"
                      setDrag(id)
                    }}
                    onDragEnd={clear}
                  >
                    <div className="board-photo">
                      <Image
                        src={homePhoto(h, 0)}
                        alt=""
                        fill
                        unoptimized
                        draggable={false}
                      />
                      <div
                        className="grip"
                        aria-hidden="true"
                        onPointerDown={(e) => {
                          if (e.pointerType === "mouse") return
                          e.currentTarget.setPointerCapture(e.pointerId)
                          touch.current = { id, x: e.clientX, y: e.clientY }
                          setDrag(id)
                        }}
                        onPointerMove={(e) => {
                          const t = touch.current
                          if (t?.id === id) {
                            e.currentTarget.closest(
                              "article"
                            )!.style.transform =
                              "translate(" +
                              (e.clientX - t.x) +
                              "px," +
                              (e.clientY - t.y) +
                              "px)"
                            over(laneAt(e))
                          }
                        }}
                        onPointerCancel={(e) => {
                          e.currentTarget.closest("article")!.style.transform =
                            ""
                          clear()
                        }}
                        onPointerUp={(e) => {
                          if (!touch.current) return
                          const to = laneAt(e)
                          e.currentTarget.closest("article")!.style.transform =
                            ""
                          if (to) place(id, to)
                          else clear()
                        }}
                      >
                        <GripHorizontal size={17} />
                      </div>
                    </div>
                    <button
                      type="button"
                      className="board-name"
                      onClick={() => open(h)}
                    >
                      <b>{tr(homePrice(h))}</b>
                      <span>{h.area || h.city}</span>
                      <small>
                        {h.size} m² · {h.rooms} {tr("szoba")}
                      </small>
                    </button>
                    <select
                      aria-label={(h.area || h.city) + tr(" állapota")}
                      value={lane}
                      onChange={(e) => place(id, e.target.value as Stage)}
                    >
                      {lanes.map((l) => (
                        <option key={l} value={l}>
                          {tr(l)}
                        </option>
                      ))}
                    </select>
                    <HomeNote id={h.id} />
                    <VisitList home={h} />
                  </article>
                )
              })}
            </section>
          )
        })}
      </div>
    </section>
  )
}

export function UnavailableSaves({ homes }: { homes: Home[] }) {
  const tr = useCopy()
  const feed = useCatalogue()
  const { state, toggle } = useBoard()
  if (!feed) return null
  const gone = state.saved.filter(
    (id) =>
      listingId(id) &&
      id.startsWith("rent-") === !!homes[0]?.lease &&
      !feed.listings.some((h) => h.id === id)
  )
  if (!gone.length) return null
  return (
    <details className="disclose">
      <summary>
        {tr("Már nem elérhető", "Unavailable")} · {gone.length}
      </summary>
      <p className="note">
        {tr(
          "Ezek a hirdetések már nem nyilvánosak. A személyes jegyzeteid megmaradnak.",
          "These homes are no longer public. Your private notes are retained."
        )}
      </p>
      {gone.map((id) => (
        <div className="actions" key={id}>
          <span>#{id.slice(-8)}</span>
          <button className="chip" onClick={() => toggle(id)}>
            {tr("Mentés törlése", "Remove bookmark")}
          </button>
        </div>
      ))}
    </details>
  )
}
