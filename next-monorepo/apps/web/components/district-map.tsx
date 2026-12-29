import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { ArrowLeft, ChevronDown, Maximize, Minus, Plus } from "lucide-react"
import budapest from "@/lib/budapest-boundaries.json"
import hungary from "@/lib/hungary.json"
import type { Municipality } from "./use-municipalities"
import { useCopy } from "./language"
import { darkTone, heatColor, HeatGradients } from "./heat-key"
import { MunicipalityPicker } from "./municipality-picker"

type District = { name: string; box: number[] }
type Row = {
  name: string
  x: number
  y: number
  path: string
  title: string
  tone: number
  active: boolean
  outside: boolean
}
type Camera = { x: number; y: number; k: number; smooth?: boolean }
type Point = { x: number; y: number }
const countryBox = hungary.box
function fit(box: number[], width: number, height: number): Camera {
  const [x = 0, y = 0, w = 1, h = 1] = box
  return { x: x + w / 2, y: y + h / 2, k: Math.min(width / w, height / h) }
}
function countyName(name: string) {
  if (name === "Budapest") return "Bp."
  return name
    .split(" ")[0]!
    .split("-")
    .map((part, _, parts) =>
      parts.length === 1
        ? part
        : part.slice(0, /^(Gy|Sz|Cs)/.test(part) ? 2 : 1) + "."
    )
    .join("")
}
function distance([a, b]: Point[]) {
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
}

export function DistrictMap({
  city,
  multiple,
  focus,
  names,
  zones,
  tones,
  townLabels,
  localScale,
  guide: localGuide,
  zone,
  selectZone,
  choose,
  reset,
  stops,
  hint,
  rows,
}: {
  city: boolean
  multiple: boolean
  focus?: District
  names: string[]
  zones: Municipality[]
  tones: Map<string, number>
  townLabels: Map<string, string>
  localScale: boolean
  guide?: string
  zone: string
  selectZone: (name: string) => void
  choose: (name: string) => void
  reset: () => void
  stops: number
  hint: string
  rows: Row[]
}) {
  const tr = useCopy()
  const gradient = useId()
  const paint = (tone: number) => `url(#${gradient}-${tone})`
  const svg = useRef<SVGSVGElement>(null)
  const [size, resize] = useState<{ width: number; height: number } | null>(
    null
  )
  const { width, height } = size ?? { width: 600, height: 500 }
  const [hover, preview] = useState("")
  const [manual, move] = useState<Camera | null>(null)
  const pointers = useRef(new Map<number, Point>())
  const dragged = useRef(false)
  const box = city ? budapest.box : countryBox
  const home = fit(box, width - 12, height - 12)
  const frame = focus ? fit(focus.box, width * 0.88, height * 0.88) : home
  const camera = manual ?? frame
  const { x, y, k } = camera
  const ratio = k / home.k
  // Zoom only magnifies the active level. Selection opens local detail.
  const limit = focus ? (city ? 32 : 48) : 4
  const canReset = !!focus || ratio > 1.001

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width && entry.contentRect.height) {
        resize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        })
      }
    })
    observer.observe(svg.current!)
    return () => observer.disconnect()
  }, [])
  // A new district changes the frame. Selecting a neighbourhood never does.
  useLayoutEffect(() => {
    move(null)
    preview("")
  }, [focus?.name, multiple, width, height])

  function overview() {
    move(null)
    preview("")
    if (focus) reset()
  }
  useEffect(() => {
    if (!canReset) return
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat
      )
        return
      const map = svg.current?.closest(".areas")
      if (
        !map ||
        document.querySelector(
          'dialog[open], [role="dialog"][data-state="open"], .nav-toggle[aria-expanded="true"]'
        )
      )
        return
      const target = event.target
      if (
        target instanceof Element &&
        !map.contains(target) &&
        ((map.matches('[data-inline="true"]') && target !== document.body) ||
          target.closest(
            'input, textarea, select, [contenteditable="true"], [role="combobox"]'
          ))
      )
        return
      event.preventDefault()
      if (
        target instanceof Element &&
        target.closest(".atlas-top, .atlas-tools")
      ) {
        map
          .querySelector<HTMLSelectElement>(".map-place select")
          ?.focus({ preventScroll: true })
      }
      overview()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  })
  function navigate(
    factor: number,
    anchor: Point,
    dx = 0,
    dy = 0,
    smooth = false
  ) {
    const next = Math.min(home.k * limit, Math.max(home.k, k * factor))
    if (next <= home.k * 1.001) {
      if (factor < 1) overview()
      return
    }
    const clamp = (n: number, i: number) =>
      Math.max(box[i]!, Math.min(n, box[i]! + box[i + 2]!))
    move({
      k: next,
      smooth,
      x: clamp(x + (anchor.x - width / 2) * (1 / k - 1 / next) - dx / next, 0),
      y: clamp(y + (anchor.y - height / 2) * (1 / k - 1 / next) - dy / next, 1),
    })
  }
  useEffect(() => {
    const node = svg.current!
    function wheel(event: WheelEvent) {
      if (!event.deltaY) return
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1)
      if (!event.ctrlKey && delta > 0 && ratio <= 1) return
      event.preventDefault()
      const rect = node.getBoundingClientRect()
      navigate(
        Math.exp(
          -Math.max(
            -0.55,
            Math.min(0.55, delta * (event.ctrlKey ? 0.016 : 0.004))
          )
        ),
        { x: event.clientX - rect.left, y: event.clientY - rect.top }
      )
    }
    node.addEventListener("wheel", wheel, { passive: false })
    return () => node.removeEventListener("wheel", wheel)
  })
  function step(inward: boolean) {
    if (!inward && focus && k <= frame.k * 1.001) overview()
    else
      navigate(
        inward ? 1.7 : 1 / 1.7,
        { x: width / 2, y: height / 2 },
        0,
        0,
        true
      )
  }
  function end(id: number) {
    pointers.current.delete(id)
  }
  const guide = multiple
    ? tr(
        "Jelölj ki több területet a térképen.",
        "Select multiple areas on the map."
      )
    : focus
      ? tr(
          "Válassz városrészt a kereséshez. A színek a kerület adatait mutatják.",
          "Select a neighbourhood to search. Colours show district data."
        )
      : city
        ? tr(
            "Válassz kerületet a városrészek megjelenítéséhez.",
            "Select a district to see its neighbourhoods."
          )
        : tr(
            "Válassz vármegyét a települések megjelenítéséhez.",
            "Select a county to see its municipalities."
          )
  const labels: { x: number; y: number; w: number }[] = []
  function zoneStyle(z: Municipality) {
    const tone = tones.get(z.name)
    if (!localScale) return undefined
    if (tone === undefined) return { color: "#dedee6", fill: "#dedee6" }
    return { color: heatColor(tone, stops), fill: paint(tone) }
  }
  function zoneLabel(z: Municipality) {
    const active = zone === z.name
    const font = width < 420 ? 10 : 12
    const w = font * 0.58 * z.name.length + 10
    if (
      !active &&
      (Math.abs(z.x - x) * k + w / 2 > width / 2 ||
        Math.abs(z.y - y) * k + font > height / 2)
    )
      return null
    if (
      !active &&
      labels.some(
        (l) =>
          Math.abs(l.x - z.x) * k < (l.w + w) / 2 + (city ? 0 : 14) &&
          Math.abs(l.y - z.y) * k < font + (city ? 8 : 21)
      )
    )
      return null
    labels.push({ x: z.x, y: z.y, w })
    return (
      <g
        key={z.name}
        transform={`translate(${z.x} ${z.y}) scale(${1 / k})`}
        className="zone-label"
        style={zoneStyle(z)}
        data-ink={
          localScale
            ? darkTone(tones.get(z.name) ?? 0, stops)
              ? "light"
              : "dark"
            : undefined
        }
        onClick={(e) => {
          e.stopPropagation()
          selectZone(active ? "" : z.name)
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") preview(z.name)
        }}
        onPointerLeave={() => preview("")}
        data-selected={active}
      >
        {active && (
          <rect
            x={-w / 2}
            y={-font / 2 - 4}
            width={w}
            height={font + 8}
            rx={5}
          />
        )}
        <text textAnchor="middle" dominantBaseline="central" fontSize={font}>
          {z.name}
        </text>
      </g>
    )
  }
  const zoneHint = focus && (hover || (localScale && zone))
  const readout =
    zoneHint && names.includes(zoneHint)
      ? [zoneHint, localScale ? townLabels.get(zoneHint) : hint]
          .filter(Boolean)
          .join(" · ")
      : zoneHint
  const short = width < 420
  return (
    <>
      <div className="atlas-top">
        {focus ? (
          <>
            <button
              type="button"
              className="back-atlas"
              aria-keyshortcuts="Escape"
              onClick={overview}
            >
              <ArrowLeft size={15} />
              {city ? "Budapest" : tr("Magyarország", "Hungary")}
              <kbd aria-hidden="true">Esc</kbd>
            </button>
            {!city ? (
              <MunicipalityPicker
                key={focus.name}
                names={names}
                labels={townLabels}
                value={zone}
                choose={selectZone}
              />
            ) : (
              <label className="map-picker zone-select">
                <select
                  aria-label={tr("Városrész", "Neighbourhood")}
                  value={zone}
                  onChange={(e) => selectZone(e.target.value)}
                >
                  <option value="">
                    {tr("Összes városrész", "All neighbourhoods")}
                  </option>
                  {names.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </label>
            )}
          </>
        ) : (
          <div className="atlas-hint">{hover || hint}</div>
        )}
      </div>
      <div className="atlas-scroll">
        <svg
          ref={svg}
          aria-hidden="true"
          data-detail={!!focus}
          data-towns={!!focus && !city}
          data-pan={ratio > 1.001}
          onPointerDown={(e) => {
            if (e.button !== 0) return
            if (!pointers.current.size) dragged.current = false
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          }}
          onPointerMove={(e) => {
            const points = pointers.current
            const old = points.get(e.pointerId)
            if (!old) return
            const dx = e.clientX - old.x,
              dy = e.clientY - old.y
            if (!dragged.current && Math.hypot(dx, dy) < 4) return
            dragged.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            const prev = distance([...points.values()])
            points.set(e.pointerId, { x: e.clientX, y: e.clientY })
            const [a, b] = points.values()
            if (a && b && prev) {
              const rect = e.currentTarget.getBoundingClientRect()
              navigate(
                distance([a, b]) / prev,
                {
                  x: (a.x + b.x) / 2 - rect.left,
                  y: (a.y + b.y) / 2 - rect.top,
                },
                dx / 2,
                dy / 2
              )
            } else if (ratio > 1.001) navigate(1, { x: 0, y: 0 }, dx, dy)
          }}
          onPointerUp={(e) => end(e.pointerId)}
          onPointerCancel={(e) => end(e.pointerId)}
          onPointerLeave={(e) => {
            end(e.pointerId)
            preview("")
          }}
          onClickCapture={(e) => {
            if (dragged.current) e.stopPropagation()
          }}
        >
          <HeatGradients id={gradient} stops={stops} />
          {size && (
            <g
              className="atlas-camera"
              data-smooth={!manual || manual.smooth}
              style={{
                transform: `translate(${width / 2 - x * k}px,${height / 2 - y * k}px) scale(${k})`,
              }}
            >
              {rows.map((a) => {
                const label = city ? a.name.split(".")[0]! : countyName(a.name)
                const small =
                  city && ["I", "V", "VI", "VII", "VIII"].includes(label)
                const font = city
                  ? small
                    ? short
                      ? 8
                      : 10
                    : short
                      ? 11
                      : 14
                  : label.length > 7
                    ? 9
                    : short
                      ? 9
                      : 11
                const muted = !!focus && !a.active
                const detail = focus?.name === a.name
                const color = heatColor(a.tone, stops)
                return (
                  <g
                    key={a.name}
                    data-region={a.name}
                    data-dim={
                      multiple && !a.active && rows.some((r) => r.active)
                    }
                    onPointerLeave={() => preview("")}
                    style={{ color }}
                    data-tone={darkTone(a.tone, stops) ? "dark" : "light"}
                    data-outside={a.outside}
                    data-active={a.active}
                    data-muted={muted}
                    onClick={() => (detail ? selectZone("") : choose(a.name))}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse" && !detail) preview(a.title)
                    }}
                  >
                    <path
                      className="region"
                      d={a.path}
                      fill={paint(a.tone)}
                      fillRule="evenodd"
                    />
                    {detail &&
                      zones.map((z) => (
                        <path
                          key={z.name}
                          data-zone={z.name}
                          className="zone"
                          style={zoneStyle(z)}
                          fill={paint(a.tone)}
                          fillRule="evenodd"
                          d={z.path}
                          data-selected={zone === z.name}
                          onClick={(e) => {
                            e.stopPropagation()
                            selectZone(zone === z.name ? "" : z.name)
                          }}
                          onPointerEnter={(e) => {
                            if (e.pointerType === "mouse") preview(z.name)
                          }}
                          onPointerLeave={() => preview("")}
                        >
                          <title>{z.name}</title>
                        </path>
                      ))}
                    {detail
                      ? zones
                          .slice()
                          .sort(
                            (a, b) =>
                              Number(b.name === zone) - Number(a.name === zone)
                          )
                          .map(zoneLabel)
                      : !muted && (
                          <g
                            transform={`translate(${a.x} ${a.y}) scale(${1 / k})`}
                            className="region-label"
                          >
                            {a.active && (
                              <rect
                                x={-font * (label.length * 0.31 + 0.34)}
                                y={-font * 0.78}
                                width={font * (label.length * 0.62 + 0.68)}
                                height={font * 1.56}
                                rx={font * 0.65}
                              />
                            )}
                            <text
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={font}
                            >
                              {tr(label)}
                            </text>
                          </g>
                        )}
                  </g>
                )
              })}
            </g>
          )}
        </svg>
        <div className="atlas-tools">
          <button
            type="button"
            disabled={ratio >= limit - 0.001}
            aria-label={tr("Nagyítás")}
            onClick={() => step(true)}
          >
            <Plus size={17} />
          </button>
          <button
            type="button"
            disabled={ratio <= 1}
            aria-label={tr("Kicsinyítés")}
            onClick={() => step(false)}
          >
            <Minus size={17} />
          </button>
          <button
            type="button"
            disabled={!canReset}
            aria-keyshortcuts="Escape"
            title={tr("Teljes térkép", "Full map") + " (Esc)"}
            aria-label={tr("Teljes térkép", "Full map")}
            onClick={overview}
          >
            <Maximize size={15} />
          </button>
        </div>
      </div>
      <div className="atlas-guide">{readout || localGuide || guide}</div>
    </>
  )
}
