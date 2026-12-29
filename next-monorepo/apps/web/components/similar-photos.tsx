import { useCopy } from "./language"
import { useState } from "react"
import Image from "next/image"
import { ScanSearch } from "lucide-react"
import { useCatalog } from "@/lib/board"
import { photo, homePrice, type Home } from "@/lib/homes"
import index from "@/lib/photo-index.json"
import { layout } from "@/lib/layouts"

export function SimilarPhotos({
  home,
  items: catalog,
  id,
  open,
  plan,
}: {
  items?: Home[]
  home: Home
  id: number
  open: (home: Home, id: number) => void
  plan: () => void
}) {
  const tr = useCopy()

  const { items: sales } = useCatalog()
  const items = catalog ?? sales
  const [expanded, toggle] = useState(false)
  const entry = index[id - 1]!
  const seen = new Set([home.id])
  const results = entry.ranked
    .flatMap((n) => {
      const h = items.find((item) => item.photos.includes(n))
      if (!h || seen.has(h.id)) return []
      seen.add(h.id)
      return [{ h, n }]
    })
    .slice(0, 3)
  const model = home.layout ? layout(home) : null
  return (
    <div className="photo-links">
      <div>
        {model ? (
          <button
            type="button"
            className="room-key"
            onClick={plan}
            aria-label={tr(entry.type) + tr(" · Hely az alaprajzon")}
          >
            <svg
              viewBox={[-0.2, -2, model.width + 0.4, model.depth + 2.25].join(
                " "
              )}
            >
              {model.rooms.map((r) => (
                <rect
                  key={r.name}
                  x={r.x}
                  y={r.y}
                  width={r.w}
                  height={r.h}
                  fill={
                    r.photo === home.photos.indexOf(id) ? "#684ace" : "white"
                  }
                  stroke="#514568"
                  strokeWidth=".2"
                />
              ))}
            </svg>
            {tr(entry.type)}
          </button>
        ) : (
          <span>{tr(entry.type)}</span>
        )}
        {results.length > 0 && (
          <button
            type="button"
            className="inline"
            aria-expanded={expanded}
            onClick={() => toggle(!expanded)}
          >
            <ScanSearch size={16} />
            {tr("Hasonló képek")}
          </button>
        )}
      </div>
      {expanded && (
        <>
          <small>
            Más hirdetések a képtípus, a színek és a fények alapján.
          </small>
          <div className="related-shots">
            {results.map(({ h, n }) => (
              <button type="button" key={h.id} onClick={() => open(h, n)}>
                <Image
                  unoptimized
                  width={164}
                  height={123}
                  alt={tr(index[n - 1]!.type)}
                  src={photo(n)}
                />
                <strong>{h.area}</strong>
                <small>{tr(homePrice(h))}</small>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
