import { useState } from "react"
import { ArrowRight, MapPin, Check, ChevronDown } from "lucide-react"
import { homes, money, perMeter, price } from "@/lib/homes"
import { matches, districts, type Filters } from "@/lib/search"
import regions from "@/lib/regions.json"
import { Orb } from "./brand"
import { selectedDistricts, toggleDistrict } from "@/lib/search"
import {
  layers,
  layerKeys,
  market,
  median,
  valueLabel,
  type Layer,
} from "@/lib/district-market"
import { DistrictInsights, RentalRules } from "./district-insights"

type Scope = keyof typeof regions
const scopes = { hungary: "Magyarország", budapest: "Budapest" }

export function AreaExplorer({
  filters = {},
  inline = false,
  onSelect,
  initialScope,
  initialLayer,
}: {
  filters?: Filters
  inline?: boolean
  initialLayer?: string | null
  initialScope?: Scope
  onSelect: (place: string) => void
}) {
  const initial = filters.place ?? ""
  const [scope, setScope] = useState<Scope>(
    initialScope ?? (initial.endsWith("vármegye") ? "hungary" : "budapest")
  )
  const [selected, setSelected] = useState(initial)
  function select(name: string, next = scope, view = layer) {
    setSelected(name)
    if (!inline) {
      const params = new URLSearchParams({ view: "terkep", scope: next })
      params.set("layer", view)
      if (name) params.set("place", name)
      history.replaceState({ market: true }, "", "?" + params)
    }
  }
  const [hover, preview] = useState("")
  const city = scope === "budapest"
  const { areas, viewBox } = regions[scope]
  const [layer, setLayer] = useState<Layer>(
    layerKeys.find((key) => key === initialLayer) ??
      (inline ? "count" : "growth")
  )
  const [zoom, setZoom] = useState(false)
  const metric = city ? layer : "count"
  const chosen = city ? selectedDistricts(selected) : []
  const current = city
    ? chosen.length
      ? selected
      : "Budapest"
    : areas.some((a) => a.name === selected)
      ? selected
      : ""
  const toggle = (name: string) => {
    select(city && name !== "Budapest" ? toggleDistrict(current, name) : name)
    preview("")
  }
  const items = homes.filter((h) =>
    matches(h, { ...filters, place: undefined })
  )
  const rows = areas.map((a) => ({
    ...a,
    data: city ? market.find((d) => d.name === a.name) : undefined,
    homes: items.filter((h) => matches(h, { place: a.name })),
  }))
  const group = items.filter((h) => matches(h, { place: current || undefined }))
  const sorted = rows
    .slice()
    .sort((a, b) =>
      city
        ? districts.indexOf(a.name.split(".")[0]!.toLowerCase()) -
          districts.indexOf(b.name.split(".")[0]!.toLowerCase())
        : a.name.localeCompare(b.name, "hu")
    )
  const all = city ? "Budapest" : "Egész ország"
  const counts = rows
    .filter((a) => a.homes.length > 0)
    .sort((a, b) => b.homes.length - a.homes.length)
  const central = group.length ? median(group.map(perMeter)) : 0
  const lowest = group.slice().sort((a, b) => perMeter(a) - perMeter(b))[0]
  const title =
    chosen.length > 1 ? chosen.length + " kiválasztott kerület" : current || all
  const getValue = (row: (typeof rows)[number]) =>
    metric === "count" ? row.homes.length : row.data![metric]
  const ranked = city
    ? sorted.slice().sort((a, b) => getValue(b) - getValue(a))
    : []
  const peak = Math.max(1, ...ranked.map(getValue))
  const { breaks, unit } = layers[metric]
  const description = (a: (typeof rows)[number]) =>
    a.name + " · " + valueLabel(metric, getValue(a))

  function switchTo(next: Scope) {
    if (scope === next) return
    setScope(next)
    setZoom(false)
    select(next === "budapest" ? "Budapest" : "", next)
    preview("")
  }

  return (
    <div className="areas" data-inline={inline}>
      <div className="areas-tools">
        <div role="group" aria-label="Térkép nézete">
          {(Object.keys(scopes) as Scope[]).map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={scope === k}
              onClick={() => switchTo(k)}
            >
              {scopes[k]}
            </button>
          ))}
        </div>
        <label>
          <MapPin size={16} />
          <select
            aria-label={city ? "Kerület" : "Terület"}
            value={city ? "" : current}
            onChange={(e) => toggle(e.target.value)}
          >
            {city && (
              <option value="" disabled>
                {chosen.length
                  ? chosen.length <= 3
                    ? current
                    : title
                  : "Összes kerület"}
              </option>
            )}
            <option value={city ? "Budapest" : ""}>{all}</option>
            {sorted.map((a) => (
              <option key={a.name} value={a.name}>
                {chosen.includes(a.name) ? "✓ " : ""}
                {a.name} · {a.homes.length} db
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </label>
      </div>
      {city && (
        <div className="map-layers" role="group" aria-label="Térképréteg">
          {layerKeys.map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={layer === key}
              onClick={() => {
                setLayer(key)
                select(current, scope, key)
                preview("")
              }}
            >
              {layers[key].title}
            </button>
          ))}
        </div>
      )}
      {city && (
        <div className="district-selection">
          <span>
            {chosen.length ? current : "Több kerületet is kijelölhetsz."}
          </span>
          {chosen.length > 0 && (
            <button type="button" onClick={() => select("Budapest")}>
              Mind törlése
            </button>
          )}
        </div>
      )}
      <div className="areas-grid">
        <div className="atlas">
          <div className="atlas-top">
            <div className="atlas-hint">
              {hover ||
                (city && metric !== "count"
                  ? layers[metric].title + " · fiktív adatok"
                  : title + " · " + group.length + " hirdetés")}
            </div>
            <button
              type="button"
              aria-label={zoom ? "Kicsinyítés" : "Nagyítás"}
              aria-pressed={zoom}
              onClick={() => setZoom(!zoom)}
            >
              {zoom ? "−" : "+"}
            </button>
          </div>
          <div className="atlas-scroll" data-zoom={zoom}>
            <svg
              viewBox={viewBox}
              aria-hidden="true"
              onPointerLeave={() => preview("")}
            >
              {rows.map((a) => {
                const active = city
                  ? chosen.includes(a.name)
                  : current === a.name
                const count = a.homes.length
                const scale = breaks.filter(
                  (limit) => getValue(a) >= limit
                ).length
                const label = city
                  ? a.name.split(".")[0]
                  : a.name === "Budapest"
                    ? "Bp."
                    : count
                      ? a.name.split(" ")[0]
                      : ""
                const x = a.name === "Pest vármegye" ? 305 : a.x
                const y = a.name === "Pest vármegye" ? 170 : a.y
                return (
                  <g
                    key={a.name}
                    data-count={scale}
                    data-active={active}
                    onClick={() => {
                      toggle(a.name)
                    }}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") preview(description(a))
                    }}
                  >
                    <path d={a.path} />
                    <text
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      style={{
                        fontSize: city
                          ? ["I", "V", "VI", "VII", "VIII"].includes(label!)
                            ? 12
                            : 17
                          : 12,
                      }}
                    >
                      {label}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
          <div className="atlas-key">
            {(metric === "count"
              ? ["0", "1", "2", "3+"]
              : [
                  ...breaks.map(
                    (n, i) =>
                      (i ? breaks[i - 1]!.toLocaleString("hu-HU") + "–" : "") +
                      "<" +
                      n.toLocaleString("hu-HU")
                  ),
                  "≥" + breaks[2]!.toLocaleString("hu-HU"),
                ]
            ).map((n, i) => (
              <span key={n}>
                <i data-count={i} />
                {n}
              </span>
            ))}
            {unit}
            {metric === "price" ? "/m²" : ""}
          </div>
          <small className="map-credit">
            geoBoundaries{city && " · OpenStreetMap (ODbL)"}
          </small>
        </div>
        <section className="area-data">
          <div className="area-results">
            <div aria-live="polite">
              <small>{group.length} megfelelő mintahirdetés</small>
              <h2>{title}</h2>
            </div>
            <button
              type="button"
              className="area-apply"
              onClick={() => onSelect(current)}
            >
              {inline ? (
                <>
                  <Check size={16} />
                  Terület kiválasztása
                </>
              ) : (
                <>
                  {group.length
                    ? group.length + " találat megnyitása"
                    : "Keresés ezen a területen"}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
          {city && metric !== "count" && <DistrictInsights names={chosen} />}
          {metric === "count" && (
            <>
              <div aria-live="polite">
                <small>A szűrt hirdetések árai</small>
                {group.length > 0 ? (
                  <dl>
                    <div>
                      <dt>
                        {group.length === 1 ? "Irányár" : "Medián irányár"}
                      </dt>
                      <dd>
                        {price(
                          Number(median(group.map((h) => h.price)).toFixed(2))
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        {group.length === 1
                          ? "Négyzetméterár"
                          : "Medián négyzetméterár"}
                      </dt>
                      <dd>{money(central)}/m²</dd>
                    </div>
                  </dl>
                ) : (
                  <p>
                    Itt most nincs megfelelő mintahirdetés. Válassz másik
                    területet, vagy állíts be figyelőt a keresés után.
                  </p>
                )}
              </div>
              {!city && current === "Budapest" && (
                <button
                  type="button"
                  className="inline"
                  onClick={() => switchTo("budapest")}
                >
                  Kerületek megnyitása <ArrowRight />
                </button>
              )}
              <div className="area-note">
                <Orb size={22} />
                <p>
                  {lowest && group.length > 1 ? (
                    <>
                      A mintában a legalacsonyabb négyzetméterár{" "}
                      <b>{money(perMeter(lowest))}/m²</b> ({lowest.area}). Az
                      árváltozás megítéléséhez még kevés az adat.
                    </>
                  ) : lowest ? (
                    "Egyetlen hirdetésből nem lehet a környék árszintjére következtetni."
                  ) : (
                    "A színezett területeken vannak elérhető mintahirdetések."
                  )}
                </p>
              </div>
            </>
          )}
          {city && <RentalRules names={chosen} />}
          {!city && counts.length > 0 && (
            <div className="area-list">
              <b>Elérhető területek</b>
              {counts.map((a) => (
                <button
                  key={a.name}
                  type="button"
                  aria-pressed={current === a.name}
                  onClick={() => select(a.name)}
                >
                  <span>{a.name}</span>
                  <span>{a.homes.length} hirdetés</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
      {city && !inline && (
        <section className="map-rank">
          <h2>{layers[metric].title} kerületenként</h2>
          <p>
            {metric === "count"
              ? "A kereshető mintahirdetések száma."
              : "Fiktív adatok · 2026 IV. negyedév · az árváltozás egy évre vonatkozik."}{" "}
            Válassz a listából a térkép frissítéséhez.
          </p>
          <div>
            {ranked.map((a) => (
              <button
                key={a.name}
                type="button"
                aria-pressed={chosen.includes(a.name)}
                onClick={() => toggle(a.name)}
              >
                <span>
                  {a.name}
                  {a.name !== a.data?.area && <small>{a.data?.area}</small>}
                </span>
                <span className="rank-track">
                  <i
                    style={{
                      width: (Math.abs(getValue(a)) / peak) * 100 + "%",
                    }}
                  />
                </span>
                <strong>{valueLabel(metric, getValue(a))}</strong>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
