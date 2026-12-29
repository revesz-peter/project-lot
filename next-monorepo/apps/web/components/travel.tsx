import { useCopy } from "./language"
import { hubs, modes, unpackTrip } from "@/lib/neighborhood"
import { Clock3 } from "lucide-react"
export function TravelFields({
  value,
  change,
  always = false,
}: {
  value?: string
  change: (trip?: string) => void
  always?: boolean
}) {
  const tr = useCopy()

  const trip = unpackTrip(value)
  const { hub, mode, limit } = trip ?? { hub: 0, mode: 0, limit: 30 }
  const controls = (
    <div className="travel-fields">
      <label>
        {tr("Úti cél")}
        <select
          value={hub}
          onChange={(e) => change([e.target.value, mode, limit].join("-"))}
        >
          {hubs.map((x, i) => (
            <option key={x} value={i}>
              {tr(x)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {tr("Közlekedés")}
        <select
          value={mode}
          onChange={(e) => change([hub, e.target.value, limit].join("-"))}
        >
          {modes.map((x, i) => (
            <option key={x} value={i}>
              {tr(x)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {tr("Legfeljebb")}
        <select
          value={trip ? limit : ""}
          onChange={(e) =>
            change(
              e.target.value ? [hub, mode, e.target.value].join("-") : undefined
            )
          }
        >
          <option value="">{tr("Nincs korlát")}</option>
          {[...new Set([15, 20, 25, 30, 40, 45, 60, 90, 120, 150, limit])]
            .sort((a, b) => a - b)
            .map((n) => (
              <option key={n} value={n}>
                {n} {tr("perc")}
              </option>
            ))}
        </select>
      </label>
      <small>
        {tr(
          "Hétköznap 8 órakor · becsült menetidő a kerületből vagy településről, mintaadatok.",
          "Estimated travel time from the district or town at 8 am on weekdays. Sample data."
        )}
      </small>
    </div>
  )
  if (always) return controls
  return (
    <section className="trip">
      <h3>
        <Clock3 size={16} />
        {tr("Utazási idő")}{" "}
        {trip && (
          <b>
            ≤ {trip.limit} {tr("perc")}
          </b>
        )}
      </h3>
      {controls}
    </section>
  )
}
