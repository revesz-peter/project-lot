import { useCopy } from "./language"
import { Check, ChevronRight } from "lucide-react"
import { extras, type Filters } from "@/lib/search"

type FieldProps = { filters: Filters; change: (next: Filters) => void }

export function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="progress-bars" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} data-current={step === i} data-done={step > i} />
      ))}
    </div>
  )
}

export function ChoiceCard({
  label,
  description,
  selected,
  onSelect,
}: {
  label: string
  description?: string
  selected?: boolean
  onSelect: () => void
}) {
  return (
    <button
      className="setup-card"
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
    >
      {selected !== undefined && <span>{selected && <Check size={13} />}</span>}
      <span className="choice-label">
        <span>{label}</span>
        {description && <small>{description}</small>}
      </span>
      {selected === undefined && <ChevronRight size={16} />}
    </button>
  )
}

function Minimum({
  value,
  change,
  title,
  values,
  unit,
}: {
  value?: number
  change: (n?: number) => void
  title: string
  values: number[]
  unit: string
}) {
  const tr = useCopy()

  return (
    <fieldset className="minimum-field">
      <legend>{title}</legend>
      <div className="pills">
        {values.map((n) => (
          <button
            type="button"
            className="chip"
            key={n}
            aria-pressed={value === n}
            onClick={() => change(value === n ? undefined : n)}
          >
            {n}+ {unit}
          </button>
        ))}
        <input
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          placeholder={unit === "szoba" ? tr("Egyéb") : tr("Saját m²")}
          aria-label={title}
          value={value ?? ""}
          onChange={(e) => {
            const n = Math.floor(Number(e.target.value))
            change(n > 0 ? n : undefined)
          }}
        />
      </div>
    </fieldset>
  )
}

export function SpaceFields({ filters: f, change }: FieldProps) {
  const tr = useCopy()

  return (
    <div className="buyer-fields">
      <Minimum
        title={tr("Minimum alapterület (m²)")}
        unit="m²"
        value={f.size}
        values={f.kind === "Ház" ? [80, 100, 120, 150] : [30, 45, 60, 80]}
        change={(size) => change({ ...f, size })}
      />
      <Minimum
        title={tr("Minimum szobaszám")}
        unit="szoba"
        value={f.rooms}
        values={[1, 2, 3, 4]}
        change={(rooms) => change({ ...f, rooms })}
      />
    </div>
  )
}

export function HomeFeatures({
  filters: f,
  change,
  kind = f.kind,
}: FieldProps & { kind?: Filters["kind"] }) {
  const tr = useCopy()

  const apartment = kind === "Lakás"
  const outdoor = kind === "Ház" || kind === "Nyaraló"
  const options = (Object.keys(extras) as (keyof typeof extras)[]).filter(
    (k) => {
      if (["reduced", "plan", "soon", "quiet"].includes(k)) return true
      if (outdoor)
        return (
          k === "garage" ||
          k === "groundBedroom" ||
          (k === "garden" && !f.gardenSize)
        )
      if (apartment) return k !== "garden" && k !== "groundBedroom"
      return k !== "garden" || !f.gardenSize
    }
  )
  return (
    <div className="buyer-fields">
      {!outdoor && (
        <fieldset>
          <legend>{tr("Galériás lakást szeretnél?")}</legend>
          <div className="pills">
            {(
              [
                ["Mindegy", undefined],
                ["Galériás", "yes"],
                ["Galéria nélkül", "no"],
              ] as const
            ).map(([label, gallery]) => (
              <button
                type="button"
                className="chip"
                key={label}
                aria-pressed={f.gallery === gallery}
                onClick={() => change({ ...f, gallery })}
              >
                {tr(label)}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {!apartment && (
        <Minimum
          title={tr("Minimum kertméret (m²)")}
          unit="m²"
          value={f.gardenSize}
          values={[100, 250, 400, 500]}
          change={(gardenSize) =>
            change({
              ...f,
              gardenSize,
              garden: gardenSize ? undefined : f.garden,
            })
          }
        />
      )}
      <fieldset>
        <legend>{tr("Mi legyen még? Többet is jelölhetsz.")}</legend>
        <div className="pills">
          {options.map((k) => (
            <button
              type="button"
              className="chip"
              key={k}
              aria-pressed={!!f[k]}
              onClick={() => change({ ...f, [k]: !f[k] })}
            >
              {f[k] && <Check size={14} />}
              {tr(extras[k])}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
