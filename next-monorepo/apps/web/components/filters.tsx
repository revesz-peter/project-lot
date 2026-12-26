import { AreaExplorer } from "./area-explorer"
import { Map as MapIcon } from "lucide-react"
import { useState } from "react"
import { ArrowRight, ChevronDown, MapPin, Search } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import {
  withKind,
  kinds,
  labels,
  matches,
  places,
  districtNames,
  selectedDistricts,
  toggleDistrict,
  type Filters,
} from "@/lib/search"
import { homes } from "@/lib/homes"
import { HomeFeatures } from "./onboarding"
import { relax } from "@/lib/lea"

export type SearchMode = "filters" | "guide"
type Props = {
  filters: Filters
  change: (f: Filters) => void
  apply: () => void
}

export function DistrictPicker({
  place,
  select,
}: {
  place?: string
  select: (place: string) => void
}) {
  const selected = selectedDistricts(place)
  if (place !== "Budapest" && !selected.length) return null
  return (
    <details className="district-picker">
      <summary>
        <span>Kerületek</span>
        <strong>
          {selected.length
            ? selected.map((n) => n.split(" ")[0]).join(", ")
            : "Mind"}
        </strong>
        <ChevronDown size={16} />
      </summary>
      <fieldset className="district-choices">
        <legend>
          <span>Több kerületet is kijelölhetsz.</span>
        </legend>
        <div>
          <button
            type="button"
            aria-pressed={!selected.length}
            onClick={() => select("Budapest")}
          >
            Mind
          </button>
          {districtNames.map((n) => (
            <button
              type="button"
              key={n}
              aria-label={n}
              aria-pressed={selected.includes(n)}
              onClick={() => select(toggleDistrict(place, n))}
            >
              {n.split(" ")[0]}
            </button>
          ))}
        </div>
      </fieldset>
    </details>
  )
}

export function CriteriaFields({
  filters: f,
  change,
}: Pick<Props, "filters" | "change">) {
  const [advanced, setAdvanced] = useState(
    f.maxSize !== undefined || !!f.plot || !!f.seller
  )
  function input(
    key: "min" | "max" | "size" | "rooms" | "maxSize" | "plot",
    label: string,
    placeholder: string
  ) {
    const price = key === "min" || key === "max"
    return (
      <label>
        {label}
        <input
          type="number"
          step={price ? "any" : 1}
          min="0"
          inputMode={price ? "decimal" : "numeric"}
          placeholder={placeholder}
          value={f[key] ?? ""}
          onChange={(e) =>
            change({
              ...f,
              [key]: e.target.value ? Number(e.target.value) : undefined,
              ...(key === "max" ? { strict: false } : {}),
            })
          }
        />
      </label>
    )
  }
  return (
    <div className="option-fields">
      <div className="option-row">
        <label>
          Település vagy városrész
          <span className="place-select">
            <MapPin size={16} />
            <select
              value={
                selectedDistricts(f.place).length ? "Budapest" : (f.place ?? "")
              }
              onChange={(e) =>
                change({ ...f, place: e.target.value || undefined })
              }
            >
              <option value="">Bárhol</option>
              {f.place &&
                !selectedDistricts(f.place).length &&
                !places.includes(f.place) && <option>{f.place}</option>}
              {places
                .filter((p) => !p.endsWith(" kerület"))
                .map((p) => (
                  <option key={p}>{p}</option>
                ))}
            </select>
          </span>
        </label>
        <fieldset>
          <legend>Ingatlan típusa</legend>
          <div className="kind-set">
            {([undefined, ...kinds] as const).map((k) => (
              <button
                type="button"
                aria-pressed={f.kind === k}
                key={k ?? "all"}
                onClick={() => change(withKind(f, k))}
              >
                {k ?? "Összes"}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <DistrictPicker
        place={f.place}
        select={(place) => change({ ...f, place })}
      />
      <div className="option-numbers">
        {input("min", "Min. ár (M Ft)", "0")}
        {input(
          "max",
          f.strict ? "Ár alatt (M Ft)" : "Max. ár (M Ft)",
          "Bármennyi"
        )}
        {input("size", "Min. méret (m²)", "0")}
        {input("rooms", "Min. szobaszám", "0")}
      </div>
      <HomeFeatures filters={f} change={change} />
      <details
        open={advanced}
        onToggle={(e) => setAdvanced(e.currentTarget.open)}
      >
        <summary>
          További szűrők
          <ChevronDown size={16} />
        </summary>
        <div className="option-advanced">
          {input("maxSize", "Max. méret (m²)", "Bármekkora")}
          {f.kind !== "Lakás" && input("plot", "Min. telek (m²)", "0")}
          <label>
            Hirdető
            <select
              value={f.seller ?? ""}
              onChange={(e) =>
                change({
                  ...f,
                  seller: (e.target.value as Filters["seller"]) || undefined,
                })
              }
            >
              <option value="">Összes</option>
              <option>Magánszemély</option>
              <option>Ingatlanközvetítő</option>
            </select>
          </label>
        </div>
      </details>
    </div>
  )
}

export function SearchOptions({ filters: f, change, apply }: Props) {
  const [map, showMap] = useState(false)
  const count = homes.filter((h) => matches(h, f)).length
  const invalid =
    (f.min ?? 0) > (f.max ?? Infinity) ||
    (f.size ?? 0) > (f.maxSize ?? Infinity)
  const alternative = !invalid && !count ? relax(f) : undefined
  return (
    <form
      id="search-options"
      className="search-options"
      aria-label="Szűrők"
      onSubmit={(e) => {
        e.preventDefault()
        if (invalid) return
        apply()
      }}
    >
      <button
        type="button"
        className="open-map inline"
        aria-expanded={map}
        onClick={() => showMap(!map)}
      >
        <MapIcon />
        {map ? "Térkép bezárása" : "Választás térképen"}
      </button>
      {map && (
        <AreaExplorer
          inline
          filters={f}
          onSelect={(place) => {
            change({ ...f, place: place || undefined })
            showMap(false)
            requestAnimationFrame(() =>
              document
                .querySelector<HTMLSelectElement>(
                  "#search-options .place-select select"
                )
                ?.focus()
            )
          }}
        />
      )}
      <CriteriaFields filters={f} change={change} />
      {invalid ? (
        <p role="alert">A felső határ nem lehet kisebb az alsónál.</p>
      ) : (
        alternative && (
          <button
            className="relax"
            type="button"
            onClick={() => change(alternative.next)}
          >
            „{alternative.label}” nélkül {alternative.count} találat{" "}
            <ArrowRight size={15} />
          </button>
        )
      )}
      <div className="actions">
        <button
          className="clear-options inline"
          type="button"
          onClick={() => change({})}
        >
          Alaphelyzet
        </button>
        <Button type="submit" className="action" disabled={invalid}>
          <Search />
          <span aria-live="polite">
            {invalid ? "Keresés" : count + " találat"}
          </span>
        </Button>
      </div>
    </form>
  )
}

export type Alert = {
  id: string
  filters: Filters
  email: string
  frequency: string
  paused: boolean
}
export const summary = (f: Filters) =>
  labels(f)
    .map(([, s]) => s)
    .join(" · ") || "Minden eladó ingatlan"
