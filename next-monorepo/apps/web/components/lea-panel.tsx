import { useCopy } from "./language"
import {
  useState,
  useSyncExternalStore,
  type ReactNode,
  type CSSProperties,
} from "react"
import { useStored } from "@/lib/account-store"

function subscribeViewport(update: () => void) {
  window.addEventListener("resize", update)
  return () => window.removeEventListener("resize", update)
}

const minimum = 320

export function LeaPanel({
  children,
  detail = false,
  seller = false,
}: {
  children: ReactNode
  detail?: boolean
  seller?: boolean
}) {
  const tr = useCopy()

  const viewport = useSyncExternalStore(
    subscribeViewport,
    () => window.innerWidth,
    () => 0
  )
  const [preferred, save] = useStored<number | null>("lea-width", null)
  const [drag, setDrag] = useState<{
    id: number
    offset: number
    width: number
  } | null>(null)
  const maximum = Math.max(minimum, Math.min(600, Math.floor(viewport * 0.4)))
  const clamp = (value: number) =>
    Math.min(maximum, Math.max(minimum, Math.round(value)))
  const initial = Math.min(525, Math.max(370, viewport * 0.305))
  const width = clamp(
    drag?.width ?? (typeof preferred === "number" ? preferred : initial)
  )
  const Panel = detail ? "div" : "aside"

  return (
    <Panel
      className={
        detail ? "side" : seller ? "browse-lea seller-lea" : "browse-lea"
      }
      aria-label={detail ? undefined : "Lea"}
      style={
        viewport
          ? ({ "--rail-width": width + "px" } as CSSProperties)
          : undefined
      }
    >
      {children}
      <div
        className="lea-divider"
        role="separator"
        tabIndex={0}
        aria-label={tr("Lea paneljének szélessége")}
        aria-orientation="vertical"
        aria-valuemin={minimum}
        aria-valuemax={maximum}
        aria-valuenow={width}
        aria-valuetext={width + " képpont"}
        title="Húzd a méretezéshez. Dupla kattintással visszaáll az eredeti méret."
        data-dragging={!!drag}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || drag) return
          e.currentTarget.setPointerCapture(e.pointerId)
          setDrag({ id: e.pointerId, offset: e.clientX - width, width })
        }}
        onPointerMove={(e) => {
          if (drag?.id === e.pointerId)
            setDrag({ ...drag, width: clamp(e.clientX - drag.offset) })
        }}
        onPointerUp={(e) => {
          if (drag?.id !== e.pointerId) return
          const next = clamp(e.clientX - drag.offset)
          // Keep the responsive default until the divider actually moves.
          if (next !== clamp(preferred ?? initial)) save(next)
          setDrag(null)
        }}
        onLostPointerCapture={() => setDrag(null)}
        onDoubleClick={() => save(null)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 40 : 10
          switch (e.key) {
            case "ArrowLeft":
              save(clamp(width - step))
              break
            case "ArrowRight":
              save(clamp(width + step))
              break
            case "Home":
              save(minimum)
              break
            case "End":
              save(maximum)
              break
            case "Enter":
              save(null)
              break
            case "Escape":
              setDrag(null)
              break
            default:
              return
          }
          e.preventDefault()
        }}
      />
    </Panel>
  )
}
