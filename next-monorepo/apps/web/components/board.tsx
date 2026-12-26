import Image from "next/image"
import { useRef, useState, type PointerEvent } from "react"
import {
  ArrowRight,
  GripHorizontal,
  Heart,
  MessagesSquare,
  CalendarDays,
  Undo2,
} from "lucide-react"
import { homes, price, photo, type Home } from "@/lib/homes"
import { lanes, type Stage, type BoardState } from "@/lib/board"

const icons = [Heart, MessagesSquare, CalendarDays]
const tips = [
  "A szívvel mentett otthonok ide kerülnek.",
  "Akivel már felvetted a kapcsolatot.",
  "Amikor már van időpontod.",
]
type Props = {
  board: BoardState
  move: (id: string, stage: Stage) => boolean
  restore: (s: BoardState) => boolean
  open: (h: Home) => void
  browse: () => void
}
export function Board({ board, move, restore, open, browse }: Props) {
  const [drag, setDrag] = useState<string>()
  const [hover, over] = useState<Stage>()
  const [last, undo] = useState<{ state: BoardState; message: string }>()
  const touch = useRef<{ id: string; x: number; y: number }>(null)
  const ids = board.saved
  const stage = (id: string) => board.steps[id] ?? "Mentve"
  function clear() {
    setDrag(undefined)
    over(undefined)
    touch.current = null
  }
  function place(id: string, to: Stage) {
    if (ids.includes(id) && stage(id) !== to && move(id, to)) {
      undo({
        state: board,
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
    <section className="buyer-board" aria-label="Ingatlanok rendezése">
      <div className="board-hint" role="status">
        {last ? (
          <>
            {last.message}
            <button
              className="inline"
              onClick={() => {
                restore(last.state)
                undo(undefined)
              }}
            >
              <Undo2 />
              Visszavonás
            </button>
          </>
        ) : (
          <>
            {ids.length
              ? "Húzd át a kártyákat, vagy válassz állapotot a kártya alján."
              : "Ments el egy otthont a keresésből, hogy itt követhesd."}
            <button className="inline" onClick={browse}>
              Keresés <ArrowRight />
            </button>
          </>
        )}
      </div>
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
                {lane}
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
                      e.dataTransfer.setData("text/plain", id)
                      e.dataTransfer.effectAllowed = "move"
                      setDrag(id)
                    }}
                    onDragEnd={clear}
                  >
                    <div className="board-photo">
                      <Image
                        src={photo(h.photos[0]!)}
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
                      <b>{price(h.price)}</b>
                      <span>{h.area}</span>
                      <small>
                        {h.size} m² · {h.rooms} szoba
                      </small>
                    </button>
                    <select
                      aria-label={h.area + " állapota"}
                      value={lane}
                      onChange={(e) => place(id, e.target.value as Stage)}
                    >
                      {lanes.map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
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
