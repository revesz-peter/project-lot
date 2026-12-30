import { useCopy } from "./language"
import { useState } from "react"

import { compactFt } from "@/lib/district-market"

// See docs/product-priorities.md for the dated municipal sources.
export function RentalRules({ names }: { names: string[] }) {
  const tr = useCopy()

  const show = (n: string) => !names.length || names.includes(n + ". kerület")
  return (
    <section className="rental-rules">
      <h3>{tr("Airbnb · rövid távú kiadás")}</h3>
      <p>
        {tr(
          "Budapesten 2026. december 31-ig főszabály szerint nem regisztrálható új magán- vagy egyéb szálláshely. A szolgáltatóváltás is korlátozott lehet.",
          "Until 31 December 2026, new private and other short-term lets generally cannot be registered in Budapest. Changing the provider may also be restricted."
        )}
      </p>
      {show("VI") && (
        <p>
          <b>{tr("VI. kerület")}</b> ·{" "}
          {tr(
            "2026-tól ezekre a szálláshelyekre évi 0 nap a keret.",
            "From 2026 these lets have an annual limit of 0 days."
          )}
        </p>
      )}
      {show("VII") && (
        <p>
          <b>{tr("VII. kerület")}</b> ·{" "}
          {tr(
            "A társasházi megállapodás és az átmeneti határidők is számítanak.",
            "The building’s agreement and transitional deadlines also apply."
          )}
        </p>
      )}
      {show("VIII") && (
        <p>
          <b>{tr("VIII. kerület")}</b> ·{" "}
          {tr(
            "2027-re körzeti és épületszintű korlátokat is közzétettek.",
            "Area and building limits have been published for 2027."
          )}
        </p>
      )}
      <small>
        {tr(
          "2026. decemberi áttekintés · Kertv. 11/H. §. A kivételeket, a helyi és társasházi feltételeket címenként ellenőrizd a jegyzőnél és a közös képviselőnél.",
          "Overview from December 2026 · Kertv. Section 11/H. Check exceptions, local rules and building rules for the address with the municipality and the building manager."
        )}
      </small>
    </section>
  )
}

export function DistrictInsights({
  series,
  name,
}: {
  series: number[]
  name: string
}) {
  const tr = useCopy()
  const last = series.length - 1
  const low = Math.min(...series),
    high = Math.max(...series)
  const [point, setPoint] = useState(last)
  const x = (i: number) => 5 + (i * 288) / last
  const label = (i: number) =>
    2021 + i + " · " + compactFt(series[i]! * 1000) + "/m²"
  const y = (n: number) => 68 - ((n - low) * 58) / (high - low || 1)
  const path = series
    .map((n, i) => (i ? "L" : "M") + x(i) + " " + y(n))
    .join(" ")
  return (
    <div className="district-insights">
      <small>
        {name} · KSH · {tr("Átlagos eladási ár", "Average sale price")}
      </small>
      <div className="trend-plot" onPointerLeave={() => setPoint(last)}>
        <svg viewBox="0 0 298 78" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="quarter-fill" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".16" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
            </linearGradient>
          </defs>
          <path d={path + " L293 78 H5Z"} fill="url(#quarter-fill)" />
          <path
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          {series.map((n, i) => (
            <circle
              key={i}
              cx={x(i)}
              cy={y(n)}
              r={point === i ? 4 : 2.5}
              fill={point === i ? "currentColor" : "white"}
              stroke="currentColor"
            />
          ))}
        </svg>
        {series.map((n, i) => (
          <button
            type="button"
            key={i}
            aria-label={label(i)}
            onPointerEnter={() => setPoint(i)}
            onClick={() => setPoint(i)}
            onFocus={() => setPoint(i)}
          />
        ))}
      </div>
      <div className="trend-label">{label(point)}</div>
    </div>
  )
}
