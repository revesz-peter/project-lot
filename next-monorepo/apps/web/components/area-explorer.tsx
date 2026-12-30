import { useCopy } from "./language"
import { DealSwitch } from "./lease"
import { fitsRental, catalogHome, type Rental } from "@/lib/rentals"
import {
  matchesPlace,
  splitNeighborhood,
  neighborhoodPlace,
} from "@/lib/search"
import { useCatalog } from "@/lib/board"
import { TravelFields } from "./travel"
import {
  hubs,
  modes,
  environment,
  journey,
  unpackTrip,
} from "@/lib/neighborhood"
import { useState, useRef } from "react"
import { HeatKey, heatIndex, heatColor } from "./heat-key"
import { DistrictMap } from "./district-map"
import budapest from "@/lib/budapest-boundaries.json"
import {
  ArrowRight,
  ArrowDown,
  MapPin,
  Check,
  ChevronDown,
  Layers,
  X,
  Volume2,
  Clock3,
  TrendingUp,
  Ruler,
  Columns2,
} from "lucide-react"
import { monthly } from "@/lib/lea"
import { perMeter, depositAmount } from "@/lib/homes"
import { matches, districts, type Filters } from "@/lib/search"
import salesData from "@/lib/ksh-sales.json"
import hungary from "@/lib/hungary.json"
import { municipalities } from "@/lib/municipalities"
import { useMunicipalities, type Municipality } from "./use-municipalities"
import { Orb } from "./brand"
import { selectedDistricts, toggleDistrict } from "@/lib/search"
import {
  compactFt,
  layers,
  countyValue,
  nationalLayers,
  layerKeys,
  market,
  marketSummary,
  saleSource,
  rentSource,
  median,
  valueLabel,
  type Layer,
} from "@/lib/district-market"
import { DistrictInsights, RentalRules } from "./district-insights"

const ksh: Record<string, { prices: number[]; sales: number }> = salesData
const change = (latest: number, previous: number) =>
  100 * (latest / previous - 1)
function saleStat(name: string, metric: Layer) {
  const prices = ksh[name]!.prices
  return metric === "growth" ? change(prices[4]!, prices[3]!) : prices[4]!
}
type Scope = "hungary" | "budapest"
const scopes = { hungary: "Magyarország", budapest: "Budapest" }

export function AreaExplorer({
  rentals,
  filters = {},
  inline = false,
  onSelect,
  initialScope,
  initialLayer,
  initialZone,
  initialCompare = false,
}: {
  rentals?: Rental[]
  filters?: Filters
  inline?: boolean
  initialLayer?: string | null
  initialZone?: string | null
  initialCompare?: boolean
  initialScope?: Scope
  onSelect: (place: string, trip?: string) => void
}) {
  const tr = useCopy()
  const comparison = useRef<HTMLElement>(null)

  const localArea = splitNeighborhood(filters.place)
  const [zone, setZone] = useState(initialZone ?? localArea?.area ?? null)
  const rent = !!rentals
  const initial = localArea?.district ?? filters.place ?? ""
  const [scope, setScope] = useState<Scope>(
    initialScope ?? (initial.includes("vármegye") ? "hungary" : "budapest")
  )
  const [selected, setSelected] = useState(initial)
  const [multiple, setMultiple] = useState(
    initialCompare ||
      initial.includes(" + ") ||
      selectedDistricts(initial).length > 1
  )
  const [trip, setTrip] = useState(filters.trip)
  const [prior, remember] = useState({ budapest: "Budapest", hungary: "" })
  function select(
    name: string,
    next = scope,
    view = metric,
    travel = trip,
    lease = rent,
    nextZone: string | null = null,
    compareMode = multiple
  ) {
    setSelected(name)
    setZone(nextZone)
    if (!inline) {
      const params = new URLSearchParams(location.search)
      params.set("view", "terkep")
      params.set("scope", next)
      if (compareMode) params.set("compareAreas", "1")
      else params.delete("compareAreas")
      if (lease) params.set("rent", "1")
      else params.delete("rent")
      params.delete("place")
      params.delete("trip")
      params.delete("neighborhood")
      params.delete("municipality")
      if (nextZone)
        params.set(
          next === "budapest" ? "neighborhood" : "municipality",
          nextZone
        )
      params.set("layer", view)
      if (travel) params.set("trip", travel)
      if (name) params.set("place", name)
      // Keep one overview in browser history while exploring districts.
      const enter =
        next === scope &&
        !compareMode &&
        !chosen.length &&
        (city
          ? selectedDistricts(name).length === 1
          : !!municipalities[name]) &&
        !history.state?.mapDrill
      const state = { market: true, mapDrill: enter || history.state?.mapDrill }
      if (enter) history.pushState(state, "", "?" + params)
      else history.replaceState(state, "", "?" + params)
    }
  }
  const city = scope === "budapest"
  const areas = city ? budapest.areas : hungary.areas
  const rentalLayers: Layer[] = city
    ? ["rent", "rentMeter", "noise", "travel", "count"]
    : ["rent", "rentMeter", "count"]
  const options = rent
    ? rentalLayers
    : city
      ? layerKeys.filter((k) => k !== "rentMeter")
      : nationalLayers
  const meter = rent ? "rentMeter" : "sold"
  const [localLayer, setLayer] = useState<Layer>(meter)
  const layer = inline ? localLayer : layerKeys.find((k) => k === initialLayer)
  const metric: Layer = layer && options.includes(layer) ? layer : meter
  const primary = rent ? "rent" : "growth"
  const secondary: Layer =
    metric === "sold"
      ? "growth"
      : metric === "growth" || metric === "count"
        ? meter
        : "count"
  const shortcut =
    metric === meter ||
    metric === primary ||
    metric === "travel" ||
    metric === "noise"
  const chosen = city
    ? selectedDistricts(selected)
    : selected.split(" + ").filter((n) => areas.some((a) => a.name === n))
  const current = city
    ? chosen.length
      ? selected
      : "Budapest"
    : chosen.join(" + ")
  const single = !multiple && chosen.length === 1 ? chosen[0] : undefined
  const district = city
    ? budapest.areas.find((a) => a.name === single)
    : undefined
  const county =
    !city && single && municipalities[single]
      ? hungary.areas.find((a) => a.name === single)
      : undefined
  const focus = district ?? county
  const { towns, reload } = useMunicipalities(county?.id)
  const names = county
    ? [...(municipalities[county.name] ?? [])]
    : (district?.zones.map((z) => z.name) ?? [])
  if (district?.name === "I. kerület") names.push("Vároldal")
  names.sort((a, b) => a.localeCompare(b, "hu"))
  const local = zone && names.includes(zone) ? zone : ""
  const place = local ? neighborhoodPlace(current, local) : current
  const allValue = city ? "Budapest" : ""
  const toggle = (name: string) => {
    if (!city && !multiple && name === "Budapest") {
      switchTo("budapest", true)
      return
    }
    const next = !multiple
      ? chosen.includes(name)
        ? allValue
        : name
      : city
        ? toggleDistrict(current, name)
        : (chosen.includes(name)
            ? chosen.filter((n) => n !== name)
            : [...chosen, name]
          ).join(" + ")
    select(name === allValue ? allValue : next)
  }
  const route = unpackTrip(trip) ?? { hub: 0, mode: 0, limit: 30 }
  const { items: homes } = useCatalog()
  const items = rentals
    ? rentals.filter((a) => fitsRental(a, { trip })).map(catalogHome)
    : homes.filter((h) => matches(h, { ...filters, trip, place: undefined }))
  const rows = areas.map((a) => ({
    ...a,
    data: city ? market.find((d) => d.name === a.name) : undefined,
    homes: items.filter((h) => matchesPlace(h, a.name)),
  }))
  const group = items.filter((h) => matchesPlace(h, place || undefined))
  const sorted = rows
    .slice()
    .sort((a, b) =>
      city
        ? districts.indexOf(a.name.split(".")[0]!.toLowerCase()) -
          districts.indexOf(b.name.split(".")[0]!.toLowerCase())
        : a.name.localeCompare(b.name, "hu")
    )
  const all = city ? "Budapest" : tr("Egész ország")
  const central = group.length ? median(group.map(perMeter)) : 0
  const lowest = group.slice().sort((a, b) => perMeter(a) - perMeter(b))[0]
  const title =
    chosen.length > 1
      ? chosen.length +
        (city
          ? tr(" kiválasztott kerület", " districts selected")
          : tr(" kiválasztott terület", " areas selected"))
      : current || all
  const getValue = (row: (typeof rows)[number], key: Layer = metric) =>
    key === "count"
      ? row.homes.length
      : key === "sold" || key === "growth"
        ? saleStat(row.name, key)
        : !city
          ? countyValue(row.name, key)
          : key === "travel"
            ? journey(row.name, route.hub, route.mode)!
            : key === "noise" || key === "offers"
              ? environment(row.name)[key]
              : row.data![key]
  const compared = rows.filter((r) => !chosen.length || chosen.includes(r.name))
  const summary = marketSummary(chosen, city)
  const isSale = (key: Layer) => key === "sold" || key === "growth"
  const isMarket = (
    key: Layer
  ): key is "price" | "rent" | "rentMeter" | "yield" =>
    key === "price" || key === "rent" || key === "rentMeter" || key === "yield"
  const typical = (key: Layer) =>
    city && !chosen.length && isSale(key)
      ? saleStat("Budapest", key)
      : isMarket(key)
        ? summary[key]
        : median(compared.map((row) => getValue(row, key)))
  const basis =
    chosen.length > 1 || (!city && !chosen.length)
      ? tr("területi mediánok mediánja", "median of area medians")
      : tr("kínálati medián", "advertised median")
  const metricSourceDate = tr("2026. dec. 22.", "22 Dec 2026")
  const metricSource = isSale(metric)
    ? "KSH · 2025"
    : isMarket(metric)
      ? metricSourceDate
      : tr("mintaadat")
  const townLayer =
    !!county &&
    (isSale(metric) ||
      metric === "price" ||
      metric === "rentMeter" ||
      metric === "rent" ||
      metric === "count")
  const townValue = (t: Municipality) => {
    switch (metric) {
      case "sold":
        return t.sold
      case "growth":
        return t.sold && t.previous ? change(t.sold, t.previous) : undefined
      case "price":
        return t.price
      case "rentMeter":
        return t.rentMeter
      case "rent":
        return t.rentMeter === undefined ? undefined : t.rentMeter / 20
      case "count":
        return items.filter((h) => h.city === t.name).length
    }
  }
  const town = towns?.find((t) => t.name === local)
  const localMetric = townLayer && !!local
  const aggregate = localMetric ? town && townValue(town) : typical(metric)
  const missing = tr("Nincs közölt adat", "No published data")
  const perSquare =
    metric === "sold" || metric === "price" || metric === "rentMeter"
  const labelValue = (value?: number) =>
    value === undefined
      ? missing
      : tr(valueLabel(metric, value)) + (perSquare ? "/m²" : "")

  const facts: Layer[] = isSale(metric)
    ? ["sold", "growth"]
    : rent
      ? rentalLayers.filter((k) => k !== "count")
      : city
        ? ["sold", "growth", "days", "offers", "noise", "travel"]
        : ["sold", "growth"]
  function changeLayer(key: Layer) {
    setLayer(key)
    select(current, scope, key, trip, rent, zone)
  }
  const breaks =
    city && metric === "sold"
      ? [950, 1050, 1150, 1250, 1350, 1500]
      : metric === "growth"
        ? city
          ? [17, 21, 23, 25, 27, 30]
          : [0, 5, 10, 15, 20, 30]
        : !city && metric === "price"
          ? [550, 700, 800, 875, 975, 1100]
          : !city && metric === "rent"
            ? [145, 155, 165, 180, 195, 215]
            : !city && metric === "rentMeter"
              ? [2900, 3100, 3300, 3600, 3900, 4300]
              : layers[metric].breaks
  const townLabels = new Map<string, string>()
  const tones = new Map<string, number>()
  if (townLayer && towns)
    for (const t of towns) {
      const value = townValue(t)
      townLabels.set(t.name, labelValue(value))
      if (value !== undefined) tones.set(t.name, heatIndex(value, breaks))
    }
  const coverage = tones.size
  const description = (a: (typeof rows)[number]) =>
    tr(a.name) + " · " + labelValue(getValue(a))

  function switchTo(next: Scope, capital = false) {
    if (scope === next) return
    setScope(next)
    remember({ ...prior, [scope]: capital ? "" : current })
    const previous = capital ? "Budapest" : prior[next]
    const nextLayer =
      rent || metric === "count" || metric === "growth" || metric === "days"
        ? metric
        : metric === "price"
          ? "price"
          : "sold"
    setLayer(nextLayer)
    select(
      multiple
        ? previous
        : next === "budapest"
          ? (selectedDistricts(previous)[0] ?? "Budapest")
          : (previous.split(" + ")[0] ?? ""),
      next,
      nextLayer
    )
  }

  return (
    <div className="areas" data-inline={inline}>
      <div className="map-toolbar">
        {!inline && <h1>{tr("Környékek és árak")}</h1>}
        {!inline && (
          <DealSwitch
            rent={rent}
            change={(lease) => {
              select(
                current,
                scope,
                metric === "noise" || metric === "travel" || metric === "count"
                  ? metric
                  : lease
                    ? "rentMeter"
                    : "sold",
                trip,
                lease,
                zone
              )
            }}
          />
        )}
        <div
          className="map-scope"
          role="group"
          aria-label={tr("Térkép nézete")}
        >
          {(Object.keys(scopes) as Scope[]).map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={scope === k}
              onClick={() => switchTo(k)}
            >
              {tr(scopes[k])}
            </button>
          ))}
        </div>
        <div className="map-location">
          <label className="map-picker map-place">
            <MapPin size={16} />
            <select
              aria-label={city ? tr("Kerület") : tr("Vármegye", "County")}
              value={multiple ? "" : (chosen[0] ?? "")}
              onChange={(e) =>
                toggle(e.target.value === "all" ? allValue : e.target.value)
              }
            >
              <option value="" disabled>
                {city
                  ? tr("Kerület választása")
                  : tr("Vármegye választása", "Choose county")}
              </option>
              <option value="all">{all}</option>
              {sorted.map((a) => (
                <option key={a.name} value={a.name}>
                  {multiple && chosen.includes(a.name) ? "✓ " : ""}
                  {tr(a.name)}
                  {multiple ? " · " + a.homes.length + " db" : ""}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </label>
          <label className="map-multiple" data-on={multiple}>
            <input
              type="checkbox"
              checked={multiple}
              aria-label={tr(
                "Több terület összehasonlítása",
                "Compare multiple areas"
              )}
              onChange={(e) => {
                const enabled = e.target.checked
                setMultiple(enabled)
                select(
                  enabled || chosen.length === 1 ? current : allValue,
                  scope,
                  metric,
                  trip,
                  rent,
                  null,
                  enabled
                )
              }}
            />
            <Columns2 size={16} />
            {tr("Összevetés", "Compare areas")}
            {multiple && <b>{chosen.length}</b>}
          </label>
        </div>
      </div>
      <div
        className="map-layers"
        data-city={city}
        role="group"
        aria-label={tr("Gyakori térképrétegek")}
      >
        <button
          type="button"
          aria-pressed={metric === meter}
          onClick={() => changeLayer(meter)}
        >
          <Ruler size={16} />
          {rent
            ? tr("Lakbér/m²", "Rent/m²")
            : city
              ? tr("Négyzetméterár", "Price/m²")
              : tr("Eladási ár/m²", "Sale price/m²")}
        </button>
        <button
          type="button"
          aria-pressed={metric === primary}
          onClick={() => changeLayer(primary)}
        >
          <TrendingUp size={16} />
          {rent ? tr("Lakbér · 50 m²") : tr("Árváltozás")}
        </button>
        {city && (
          <>
            <button
              type="button"
              aria-pressed={metric === "noise"}
              onClick={() => changeLayer("noise")}
            >
              <Volume2 size={16} />
              {tr("Zajtérkép")}
            </button>
            <button
              type="button"
              aria-pressed={metric === "travel"}
              onClick={() => changeLayer("travel")}
            >
              <Clock3 size={16} />
              {tr("Utazási idő")}
            </button>
          </>
        )}
        <label
          className="map-picker map-metric"
          title={shortcut ? tr("További rétegek") : tr(layers[metric].title)}
        >
          <Layers size={16} />
          <select
            aria-label={tr("Térképréteg")}
            value={shortcut ? "" : metric}
            onChange={(e) => changeLayer(e.target.value as Layer)}
          >
            <option value="" hidden disabled>
              {tr("További rétegek")}
            </option>
            {options.map((k) => (
              <option key={k} value={k}>
                {tr(layers[k].title)}
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </label>
      </div>
      <div className="areas-grid">
        <div className="atlas" data-county={!!county}>
          <DistrictMap
            key={scope}
            city={city}
            multiple={multiple}
            names={names}
            zones={district?.zones ?? towns ?? []}
            localScale={townLayer}
            tones={tones}
            townLabels={townLabels}
            guide={
              county
                ? townLayer
                  ? tr(
                      "Válassz települést. Nagyíts a további nevekhez.",
                      "Select a municipality. Zoom for more names."
                    )
                  : tr(
                      "A színek a vármegye adatait mutatják.",
                      "Colours reflect county data."
                    )
                : undefined
            }
            zone={local}
            focus={focus}
            selectZone={(value) =>
              select(current, scope, metric, trip, rent, value || null)
            }
            reset={() => select(allValue)}
            choose={toggle}
            stops={breaks.length}
            hint={
              compared.length === 1
                ? description(compared[0]!)
                : metric !== "count"
                  ? tr(layers[metric].title) +
                    " · " +
                    (metric === "growth" ? "KSH · 2024–2025" : metricSource)
                  : tr(title) + " · " + group.length + tr(" hirdetés")
            }
            rows={rows.map((a) => ({
              ...a,
              title: description(a),
              active: chosen.includes(a.name),
              outside:
                metric === "travel" && !!trip && getValue(a) > route.limit,
              tone: heatIndex(getValue(a), breaks),
            }))}
          />
          {county && towns === null && (
            <button className="textlink" type="button" onClick={reload}>
              {tr(
                "A térkép betöltése sikertelen. Újra",
                "Map failed to load. Retry"
              )}
            </button>
          )}
          {county && towns === undefined && (
            <small role="status">
              {tr("Települések betöltése…", "Loading municipalities…")}
            </small>
          )}
          {townLayer && towns && (
            <div className="town-key">
              <span>
                {metric === "sold" ? "KSH · 2025" : tr(layers[metric].title)} ·{" "}
                {coverage}/{towns.length} {tr("település", "municipalities")}
              </span>
              {coverage < towns.length && (
                <span>
                  <i />
                  {missing}
                </span>
              )}
            </div>
          )}
          {multiple && chosen.length > 0 && (
            <button
              className="compare-jump"
              type="button"
              onClick={() => {
                comparison.current?.focus({ preventScroll: true })
                comparison.current?.scrollIntoView({ block: "start" })
              }}
            >
              <span>
                {chosen
                  .map((name) => name.replace(/ (kerület|vármegye)$/, ""))
                  .join(" · ")}
              </span>
              <strong>
                {tr("Összevetés", "Compare")} <ArrowDown size={14} />
              </strong>
            </button>
          )}
          <HeatKey breaks={breaks} metric={metric} />
          <small className="map-credit">
            {city ? (
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
              >
                © OpenStreetMap contributors · ODbL
              </a>
            ) : (
              <a
                href="https://www.ksh.hu/s/ingatlanadattar/terkep"
                target="_blank"
                rel="noreferrer"
              >
                KSH · Ingatlanadattár
              </a>
            )}
          </small>
        </div>
        <section className="area-data">
          {(metric === "travel" || trip) && (
            <TravelFields
              value={trip}
              always
              change={(t) => {
                setTrip(t)
                select(current, scope, metric, t ?? "", rent, zone)
              }}
            />
          )}
          {multiple && (
            <section className="area-comparison" ref={comparison} tabIndex={-1}>
              <header>
                <h2>{tr("Területek összevetése", "Compare areas")}</h2>
                {!!chosen.length && (
                  <button
                    className="textlink"
                    type="button"
                    onClick={() => select(allValue)}
                  >
                    {tr("Mind törlése", "Clear all")}
                  </button>
                )}
              </header>
              {chosen.length < 2 && (
                <p>
                  {chosen.length
                    ? tr(
                        "Válassz még egy területet a térképen.",
                        "Select one more area on the map."
                      )
                    : tr(
                        "Jelölj ki legalább két területet. A térképréteggel együtt az adatok is változnak.",
                        "Select at least two areas. Change layers to compare other figures."
                      )}
                </p>
              )}
              {chosen.length > 0 && (
                <div className="comparison-list" aria-live="polite">
                  <div className="compare-heading">
                    <span>{city ? tr("Kerület") : tr("Terület")}</span>
                    <span>{tr(layers[metric].title)}</span>
                    <span>
                      {secondary === "growth"
                        ? tr("Éves változás", "YoY change")
                        : tr(layers[secondary].title)}
                    </span>
                  </div>
                  {compared
                    .slice()
                    .sort(
                      (a, b) => chosen.indexOf(a.name) - chosen.indexOf(b.name)
                    )
                    .map((row) => (
                      <div key={row.name} className="compare-area">
                        <span>
                          <i
                            style={{
                              background: heatColor(
                                heatIndex(getValue(row), breaks),
                                breaks.length
                              ),
                            }}
                          />
                          {tr(row.name).replace(/ (vármegye|County)$/, "")}
                        </span>
                        <strong>{tr(valueLabel(metric, getValue(row)))}</strong>
                        <span>
                          {secondary === "count"
                            ? row.homes.length
                            : tr(
                                valueLabel(secondary, getValue(row, secondary))
                              )}
                        </span>
                        <button
                          type="button"
                          aria-label={
                            tr(row.name) + tr(" törlése", " · remove")
                          }
                          onClick={() => toggle(row.name)}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                </div>
              )}
              <small>{isSale(metric) ? "KSH · 2024–2025" : metricSource}</small>
            </section>
          )}
          <div className="area-results">
            {!multiple && (
              <div aria-live="polite">
                <small>
                  {group.length} {tr("megfelelő hirdetés","matching listings")}
                </small>
                <h2>{local || tr(title)}</h2>
              </div>
            )}
            <button
              type="button"
              className="area-apply"
              disabled={multiple && !chosen.length}
              onClick={() => onSelect(place, trip)}
            >
              {inline ? (
                <>
                  <Check size={16} />
                  {tr("Terület kiválasztása")}
                </>
              ) : (
                <>
                  {group.length
                    ? group.length + tr(" találat megnyitása")
                    : tr("Keresés ezen a területen")}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
          {!city && current === "Budapest" && metric !== "count" && (
            <button
              type="button"
              className="inline"
              onClick={() => switchTo("budapest")}
            >
              {tr("Kerületek megnyitása")} <ArrowRight size={16} />
            </button>
          )}
          {local && (
            <div className="area-context">
              {local === "Vároldal" && (
                <p>
                  {tr(
                    "Vároldalnak nincs külön térképi határa.",
                    "No separate boundary is available for Vároldal."
                  )}
                </p>
              )}
              <button
                type="button"
                className="textlink"
                onClick={() => select(current)}
              >
                {city
                  ? tr("Teljes kerület", "Whole district")
                  : tr("Teljes vármegye", "Whole county")}{" "}
                · {tr(current)}
              </button>
            </div>
          )}
          {metric !== "count" && (
            <div className="layer-facts">
              <small>
                {local && (localMetric ? local : tr(current)) + " · "}
                {tr(layers[metric].title)} ·{" "}
                {metric === "sold"
                  ? compared.length === 1 || (city && !chosen.length)
                    ? tr("átlag · 2025", "mean · 2025")
                    : tr(
                        "területi átlagok mediánja · 2025",
                        "median of area means · 2025"
                      )
                  : metric === "growth"
                    ? tr("éves · 2024–2025", "annual · 2024–2025")
                    : isMarket(metric)
                      ? basis
                      : tr("mintaadat", "sample data")}
              </small>
              <div className="layer-value">
                {localMetric && towns === undefined
                  ? "…"
                  : labelValue(aggregate)}
              </div>
              {metric === "sold" && (
                <p>
                  <a
                    className="market-link"
                    href="https://www.ksh.hu/s/ingatlanadattar/adattar"
                    target="_blank"
                    rel="noreferrer"
                  >
                    KSH · Ingatlanadattár
                  </a>{" "}
                  ·{" "}
                  {tr(
                    "Lakások és házak tényleges eladási árai.",
                    "Completed sales of flats and houses."
                  )}{" "}
                  {(chosen.length === 1 || (city && !chosen.length)) &&
                  (!localMetric || town?.sales)
                    ? (localMetric
                        ? town?.sales
                        : ksh[chosen[0] ?? "Budapest"]?.sales
                      )?.toLocaleString("hu-HU") +
                      tr(" adásvétel.", " transactions.")
                    : ""}
                </p>
              )}
              {metric === "noise" && (
                <p>
                  {tr("Modellezett nappali kültéri zaj.")}{" "}
                  {compared.length === 1
                    ? tr("Jellemző forrás · ") +
                      tr(environment(compared[0]!.name).source ?? "") +
                      "."
                    : tr(
                        "A sötétebb területeken nagyobb a zaj.",
                        "Darker areas are noisier."
                      )}{" "}
                  {tr(
                    "Az utcák és lakások eltérhetnek.",
                    "Actual levels vary by street and home."
                  )}
                </p>
              )}
              {metric === "offers" && (
                <p>
                  {tr(
                    "Ajánlatok száma ingatlanonként az elmúlt 30 nap mintájában. A több ajánlat erősebb vevői versenyt jelezhet.",
                    "Offers per listing in the last 30 days of sample data. More offers may indicate stronger competition."
                  )}
                </p>
              )}
              {metric === "travel" && (
                <p>
                  {tr("A menetidő kerületi becslés.")}{" "}
                  {trip
                    ? tr(
                        "A halvány kerületek kívül esnek az időkereten.",
                        "Faded districts exceed your travel time limit."
                      )
                    : tr(
                        "Adj meg időkorlátot a találatok szűkítéséhez.",
                        "Set a time limit to narrow the results."
                      )}
                </p>
              )}
              {metric === "rent" && (
                <p>
                  {tr(
                    "Havi lakbér 50 m²-es mintalakásra, rezsi és közös költség nélkül.",
                    "Monthly rent for a sample 50 m² apartment, excluding utilities and building charges."
                  )}
                </p>
              )}
              {metric === "growth" && (
                <p>
                  {tr(
                    "KSH · Az átlagos eladási ár változása négyzetméterenként. Az eladott lakások összetétele is változhat.",
                    "KSH · Change in average sale price per m². The mix of properties sold can also change."
                  )}
                </p>
              )}
              {metric === "yield" && (
                <p>
                  {tr(
                    "50 m²-es lakás 12 havi becsült bérleti díja az irányár arányában, költségek nélkül.",
                    "Estimated annual rent for a 50 m² apartment as a share of the asking price, before expenses."
                  )}
                </p>
              )}
            </div>
          )}
          <div className="map-facts">
            <small>
              {county && local
                ? tr("Vármegyei adatok", "County figures") + " · "
                : ""}
              {compared.length === 1
                ? (compared[0]!.data?.area ?? tr(title))
                : city && !chosen.length
                  ? "Budapest"
                  : tr("Területi medián")}{" "}
              {"· " + (rent ? metricSourceDate : "KSH 2025")}
            </small>
            <div>
              {facts.map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={metric === key}
                  onClick={() => changeLayer(key)}
                >
                  <span>
                    {tr(layers[key].title)}
                    {key === "growth"
                      ? tr(" · éves", " · annual")
                      : !isMarket(key) && !isSale(key)
                        ? tr(" · minta", " · demo")
                        : ""}
                  </span>
                  <strong>{tr(valueLabel(key, typical(key)))}</strong>
                </button>
              ))}
            </div>
            {city && !isSale(metric) && (
              <small>
                {tr("Menetidő ·")} {hubs[route.hub]} ·{" "}
                {tr(modes[route.mode] ?? modes[0])}
              </small>
            )}
          </div>
          {isMarket(metric) && (
            <div className="market-source">
              {tr("Lakáshirdetések · ", "Apartment listings · ")}
              <a
                className="market-link"
                href={saleSource}
                target="_blank"
                rel="noreferrer"
              >
                {tr("eladó", "sale")} (
                {summary.saleCount.toLocaleString("hu-HU")})
              </a>
              {" · "}
              <a
                className="market-link"
                href={rentSource}
                target="_blank"
                rel="noreferrer"
              >
                {tr("kiadó", "rent")} (
                {summary.rentCount.toLocaleString("hu-HU")})
              </a>
              <br />
              Négyzetméterárak ·{" "}
              {tr(
                "Az 50 m²-es lakbér és a hozam becslés.",
                "50 m² rent and yield are estimates."
              )}
            </div>
          )}
          {!rent && (single || (city && !chosen.length)) && (
            <details className="disclose">
              <summary>
                {tr("Eladási árak · 2021–2025", "Sale prices · 2021–2025")}
              </summary>
              <DistrictInsights
                series={ksh[single ?? "Budapest"]!.prices}
                name={tr(single ?? "Budapest")}
              />
            </details>
          )}
          {(metric === "count" || rent) && (
            <>
              <div aria-live="polite">
                <small>{tr("A szűrt hirdetések árai")}</small>
                {group.length > 0 ? (
                  <dl>
                    <div>
                      <dt>
                        {rentals
                          ? tr("Havi lakbér (medián)")
                          : group.length === 1
                            ? tr("Irányár")
                            : tr("Medián irányár")}
                      </dt>
                      <dd>
                        {compactFt(median(group.map((h) => h.price * 1e6)))}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        {rentals
                          ? tr("Lakbér / m²")
                          : group.length === 1
                            ? tr("Négyzetméterár")
                            : tr("Medián négyzetméterár")}
                      </dt>
                      <dd>{compactFt(central)}/m²</dd>
                    </div>
                    {rent && (
                      <>
                        <div>
                          <dt>{tr("Teljes havi becslés (medián)")}</dt>
                          <dd>{compactFt(median(group.map(monthly)))}</dd>
                        </div>
                        <div>
                          <dt>{tr("Kaució (medián)")}</dt>
                          <dd>{compactFt(median(group.map(depositAmount)))}</dd>
                        </div>
                      </>
                    )}
                  </dl>
                ) : (
                  <p>
                    Itt most nincs megfelelő mintahirdetés. Válassz másik
                    területet, vagy állíts be figyelőt a keresés után.
                  </p>
                )}
              </div>
              {!city && current === "Budapest" && metric === "count" && (
                <button
                  type="button"
                  className="inline"
                  onClick={() => switchTo("budapest")}
                >
                  {tr("Kerületek megnyitása")} <ArrowRight />
                </button>
              )}
              <div className="area-note">
                <Orb size={22} />
                <p>
                  {rentals ? (
                    tr(
                      "A mintahirdetések szűrése nem változtatja meg a térkép piaci adatait.",
                      "Filtering examples does not change the market data."
                    )
                  ) : lowest && group.length > 1 ? (
                    <>
                      A mintában a legalacsonyabb négyzetméterár{" "}
                      <b>{compactFt(perMeter(lowest))}/m²</b> ({lowest.area}).
                      Az ártrendhez válaszd az Árváltozás réteget.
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
          {city && !rent && (
            <details className="disclose">
              <summary>{tr("Airbnb · rövid távú kiadás")}</summary>
              <RentalRules names={chosen} />
            </details>
          )}
        </section>
      </div>
    </div>
  )
}
