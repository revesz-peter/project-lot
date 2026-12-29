import { useCopy } from "./language"
import { useId, useRef, useState, type PointerEvent } from "react"
import Image from "next/image"
import { Ruler, Armchair, RotateCw, Trash2, Camera } from "lucide-react"
import { photo, type Home } from "@/lib/homes"
import { layout, meters } from "@/lib/layouts"
import { useStored } from "@/lib/account-store"

type Point = { x: number; y: number }
type Piece = Point & { room: number; name: string; w: number; h: number }
const furniture = [
  ["Kanapé", 210, 90],
  ["Ágy", 160, 200],
  ["Íróasztal", 120, 65],
  ["Szekrény", 180, 60],
] as const
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))
export function FloorPlan({
  home,
  photoIndex = 0,
  view,
}: {
  home: Home
  photoIndex?: number
  view?: (index: number) => void
}) {
  const tr = useCopy()

  const roomFill = useId()
  const { rooms, width, depth, split, bottom, bath, bedroom } = layout(home)
  const [picked, pick] = useState(
    Math.max(
      0,
      rooms.findIndex((r) => r.photo === photoIndex)
    )
  )
  const room = rooms[picked]!
  const [mode, tool] = useState<"photo" | "measure" | "place">("photo")
  const [points, mark] = useState<Point[]>([])
  const [pieces, save] = useStored<Piece[]>("layout:" + home.id, [])
  const [active, focus] = useState(-1)
  const piece = pieces[active]
  const [kind, choose] = useState(0)
  const [w, setW] = useState<number>(210)
  const [h, setH] = useState<number>(90)
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Point | null>(null)
  function local(e: PointerEvent) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse()
    )
    return { x: p.x, y: p.y }
  }
  function select(index: number) {
    pick(index)
    focus(-1)
  }
  function move(i: number, x: number, y: number, rotate = false) {
    const prev = pieces[i]!
    const r = rooms[prev.room]!
    const a = rotate ? prev.h : prev.w,
      b = rotate ? prev.w : prev.h
    if (a > r.w || b > r.h) return
    const next = {
      ...prev,
      x: clamp(x, r.x, r.x + r.w - a),
      y: clamp(y, r.y, r.y + r.h - b),
      w: a,
      h: b,
    }
    save(pieces.map((p, j) => (j === i ? next : p)))
  }
  const fit = w > 0 && h > 0 && w / 100 <= room.w && h / 100 <= room.h
  const [a, b] = points
  const overlaps = pieces.some((p, i) =>
    pieces.some(
      (q, j) =>
        i < j &&
        p.room === q.room &&
        p.x < q.x + q.w &&
        p.x + p.w > q.x &&
        p.y < q.y + q.h &&
        p.y + p.h > q.y
    )
  )
  const openings = [
    [bath, bottom + 0.4, 90],
    [bath + 0.38, bottom, 0],
    [split, Math.min(bottom, bedroom) - 1.08, 90],
    [split - 1.1, depth, 0],
    [split, depth - 1.42, 90],
  ]
  const drawing = (
    <svg
      viewBox={[
        -0.5,
        -rooms[5]!.h - 0.35,
        width + 1,
        depth + rooms[5]!.h + 0.9,
      ].join(" ")}
      ref={svg}
      aria-label={tr("Méretezett mintaalaprajz")}
      data-tool={mode}
      onPointerDown={(e) => {
        if (mode !== "measure") return
        const pt = local(e)
        mark(points.length === 1 ? [...points, pt] : [pt])
      }}
    >
      <defs>
        <linearGradient id={roomFill} x2="100%" y2="100%">
          <stop stopColor="#cce4ff" />
          <stop offset=".55" stopColor="#ded3ff" />
          <stop offset="1" stopColor="#f4d8f8" />
        </linearGradient>
      </defs>
      {rooms.map((r, i) => (
        <g
          key={r.name}
          role={mode === "measure" ? undefined : "button"}
          aria-pressed={mode === "measure" ? undefined : picked === i}
          aria-label={
            mode === "measure"
              ? undefined
              : tr(r.name) + " " + meters(r.w * r.h) + " m²"
          }
          tabIndex={mode === "measure" ? undefined : 0}
          onKeyDown={(e) => {
            if (mode === "measure") return
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              select(i)
            }
          }}
          onClick={() => {
            if (mode !== "measure") select(i)
          }}
        >
          <rect
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            fill={
              picked === i && mode !== "measure"
                ? `url(#${roomFill})`
                : i === 5
                  ? "#f1f0f7"
                  : "white"
            }
            stroke={
              picked === i && mode !== "measure"
                ? "#6944c4"
                : i === 5
                  ? "#958eab"
                  : "#27252d"
            }
            strokeWidth={0.072}
          />
          {!(mode === "place" && pieces.some((p) => p.room === i)) && (
            <>
              <text
                aria-hidden="true"
                x={r.x + r.w / 2}
                y={r.y + r.h / 2 - 0.055}
                textAnchor="middle"
                fill={picked === i ? "#4f2da3" : "#25232c"}
                fontSize=".265"
                fontWeight="550"
              >
                {tr(r.name)}
              </text>{" "}
              <text
                aria-hidden="true"
                x={r.x + r.w / 2}
                y={r.y + r.h / 2 + 0.28}
                textAnchor="middle"
                fontSize=".23"
                fill="#686372"
              >
                {meters(r.w * r.h)} m²
              </text>
            </>
          )}
          {mode === "photo" && r.photo !== undefined && (
            <g
              transform={
                "translate(" + (r.x + r.w - 0.42) + " " + (r.y + 0.42) + ")"
              }
            >
              <circle r=".235" fill="#6944c4" />
              <Camera
                aria-hidden="true"
                x={-0.15}
                y={-0.15}
                width=".3"
                height=".3"
                color="white"
              />
            </g>
          )}
        </g>
      ))}
      <g pointerEvents="none">
        {openings.map(([x, y, d], i) => (
          <g
            key={i}
            transform={"translate(" + x + " " + y + ") rotate(" + d + ")"}
          >
            <path d="M0 0 H.84" stroke="white" strokeWidth=".10" />
            <path
              d="M0 0 V-.84 A.84 .84 0 0 1 .84 0"
              fill="none"
              stroke="#958fab"
              strokeWidth=".024"
            />
          </g>
        ))}
        {[
          [0, bottom * 0.31, 90],
          [width, bedroom * 0.32, 90],
          [0.66, 0, 0],
          [split + 0.6, 0, 0],
          [width, depth - 1.6, 90],
        ].map(([x, y, d], i) => (
          <g
            key={i}
            transform={"translate(" + x + " " + y + ") rotate(" + d + ")"}
          >
            <path d="M0 0 H1.47" stroke="white" strokeWidth=".11" />
            <path d="M0 0 H1.47" stroke="#8f78ce" strokeWidth=".036" />
          </g>
        ))}
      </g>
      {mode === "place" &&
        pieces.map((p, i) => (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-label={tr(p.name) + " " + (i + 1)}
            transform={"translate(" + p.x + " " + p.y + ")"}
            onPointerDown={(e) => {
              const pt = local(e)
              drag.current = { x: pt.x - p.x, y: pt.y - p.y }
              e.currentTarget.setPointerCapture(e.pointerId)
              pick(p.room)
              focus(i)
            }}
            onFocus={() => {
              pick(p.room)
              focus(i)
            }}
            onPointerMove={(e) => {
              if (
                drag.current &&
                e.currentTarget.hasPointerCapture(e.pointerId)
              ) {
                const pt = local(e)
                move(i, pt.x - drag.current.x, pt.y - drag.current.y)
              }
            }}
            onLostPointerCapture={() => (drag.current = null)}
            onKeyDown={(e) => {
              if (!e.key.startsWith("Arrow")) return
              e.preventDefault()
              move(
                i,
                p.x +
                  (e.key === "ArrowLeft"
                    ? -0.1
                    : e.key === "ArrowRight"
                      ? 0.1
                      : 0),
                p.y +
                  (e.key === "ArrowUp" ? -0.1 : e.key === "ArrowDown" ? 0.1 : 0)
              )
            }}
          >
            <rect
              width={p.w}
              height={p.h}
              rx=".09"
              fill={active === i ? "#6346b6" : "#504d59"}
              stroke="white"
              strokeWidth=".035"
            />
            <text
              x={p.w / 2}
              y={p.h / 2 + 0.06}
              textAnchor="middle"
              fill="white"
              fontSize={Math.min(0.2, p.w / 4, p.h / 2)}
            >
              {tr(p.name)}
            </text>
          </g>
        ))}
      {mode === "measure" && (
        <g pointerEvents="none">
          {a && b && (
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#684ace"
              strokeWidth=".045"
            />
          )}
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r=".092" fill="#684ace" />
          ))}
        </g>
      )}
    </svg>
  )

  if (!view)
    return (
      <div className="preview-plan" inert>
        {drawing}
      </div>
    )
  return (
    <div className="plan-editor">
      <div className="plan-tabs">
        <button
          type="button"
          aria-pressed={mode === "photo"}
          onClick={() => {
            focus(-1)
            tool("photo")
          }}
        >
          <Camera size={15} />
          {tr("Helyiségek")}
        </button>
        <button
          type="button"
          aria-pressed={mode === "measure"}
          onClick={() => {
            focus(-1)
            mark([])
            tool("measure")
          }}
        >
          <Ruler size={15} />
          {tr("Mérés")}
        </button>
        <button
          type="button"
          aria-pressed={mode === "place"}
          onClick={() => tool("place")}
        >
          <Armchair size={15} />
          {tr("Bútorok")}
        </button>
      </div>
      {mode === "photo" && (
        <small className="room-hint">
          {tr(
            "Válassz helyiséget. A kamera jelzi, hol van fotó.",
            "Select a room. A camera marks rooms with photos."
          )}
        </small>
      )}
      {drawing}
      {mode === "measure" ? (
        <div className="plan-info" aria-live="polite">
          <strong>
            {a && b
              ? meters(Math.hypot(a.x - b.x, a.y - b.y)) + " m"
              : a
                ? tr("Jelöld ki a végpontot.")
                : tr("Jelölj ki két pontot a rajzon.")}
          </strong>
          {a && (
            <button type="button" className="chip" onClick={() => mark([])}>
              {tr("Új mérés")}
            </button>
          )}
        </div>
      ) : (
        <div className="plan-info" data-room={mode === "photo"}>
          <div aria-live="polite" aria-atomic="true">
            <strong>
              {tr(room.name)} · {meters(room.w * room.h)} m²
            </strong>
            <small>
              {meters(room.w)} × {meters(room.h)} m
            </small>
          </div>
          {mode === "photo" &&
            (room.photo === undefined ? (
              <small>{tr("Nincs külön fotó")}</small>
            ) : (
              <button
                className="room-link"
                aria-label={tr("Fotó megnyitása · ") + tr(room.name)}
                onClick={() => view(room.photo!)}
                type="button"
              >
                <Image
                  src={photo(home.photos[room.photo]!)}
                  width={76}
                  height={57}
                  unoptimized
                  alt=""
                />
                {tr("Fotó →")}
              </button>
            ))}
        </div>
      )}
      {mode === "place" && (
        <>
          <div className="piece-controls">
            <select
              aria-label={tr("Bútor")}
              value={kind}
              onChange={(e) => {
                const idx = +e.target.value
                choose(idx)
                setW(furniture[idx]![1])
                setH(furniture[idx]![2])
              }}
            >
              {furniture.map(([name], i) => (
                <option value={i} key={name}>
                  {tr(name)}
                </option>
              ))}
            </select>
            <input
              aria-label={tr("Szélesség cm")}
              type="number"
              min={1}
              value={w || ""}
              onChange={(e) => setW(+e.target.value)}
            />
            ×
            <input
              aria-label={tr("Mélység cm")}
              type="number"
              min={1}
              value={h || ""}
              onChange={(e) => setH(+e.target.value)}
            />{" "}
            cm
          </div>
          <div className="piece-buttons">
            <button
              type="button"
              className="chip"
              disabled={!fit}
              onClick={() => {
                if (
                  save([
                    ...pieces,
                    {
                      room: picked,
                      name: furniture[kind]![0],
                      w: w / 100,
                      h: h / 100,
                      x: room.x + (room.w - w / 100) / 2,
                      y: room.y + (room.h - h / 100) / 2,
                    },
                  ])
                )
                  focus(pieces.length)
              }}
            >
              {tr("+ Elhelyezés")}
            </button>
            {piece && (
              <>
                <button
                  type="button"
                  className="chip"
                  aria-label={tr("Forgatás")}
                  disabled={piece.h > room.w || piece.w > room.h}
                  onClick={() => move(active, piece.x, piece.y, true)}
                >
                  <RotateCw size={15} />
                </button>
                <button
                  type="button"
                  aria-label={tr("Bútor törlése")}
                  className="chip"
                  onClick={() => {
                    save(pieces.filter((_, i) => i !== active))
                    focus(-1)
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </>
            )}
          </div>
          <small role="status">
            {!fit
              ? tr("Ezzel a mérettel nem fér el.")
              : overlaps
                ? tr("A bútorok fedik egymást.")
                : tr(
                    "Válassz helyiséget. A bútort húzással vagy a nyilakkal mozgathatod.",
                    "Select a room. Drag furniture or move it with the arrow keys."
                  )}
          </small>
        </>
      )}
      <small>
        {tr(
          "Mintaalaprajz · a méretek tájékoztató jellegűek.",
          "Sample floor plan · Dimensions are approximate."
        )}
      </small>
    </div>
  )
}
