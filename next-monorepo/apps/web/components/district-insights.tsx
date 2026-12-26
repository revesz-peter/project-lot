import { useState } from "react"

import { market, median, valueLabel } from "@/lib/district-market"
import { money } from "@/lib/homes"
import { Orb } from "./brand"

// See docs/product-priorities.md for the dated municipal sources.
export function RentalRules({ names }: { names: string[] }) {
  const show = (n: string) => !names.length || names.includes(n + ". kerület")
  return (
    <section className="rental-rules">
      <h3>Airbnb · rövid távú kiadás</h3>
      <p>
        Budapesten 2026. december 31-ig főszabály szerint nem regisztrálható új
        magán- vagy egyéb szálláshely. A szolgáltatóváltás is korlátozott lehet.
      </p>
      {show("VI") && (
        <p>
          <b>VI. kerület</b> · 2026-tól ezekre a szálláshelyekre évi 0 nap a
          keret.
        </p>
      )}
      {show("VII") && (
        <p>
          <b>VII. kerület</b> · A társasházi megállapodás és az átmeneti
          határidők is számítanak.
        </p>
      )}
      {show("VIII") && (
        <p>
          <b>VIII. kerület</b> · 2027-re körzeti és épületszintű korlátokat is
          közzétettek.
        </p>
      )}
      <small>
        2026. decemberi áttekintés · Kertv. 11/H. §. A kivételeket, a helyi és
        társasházi feltételeket címenként ellenőrizd a jegyzőnél és a közös
        képviselőnél.
      </small>
    </section>
  )
}

export function DistrictInsights({ names }: { names: string[] }) {
  const rows = names.length
    ? market.filter((r) => names.includes(r.name))
    : market
  const series = Array.from({ length: 5 }, (_, i) =>
    median(rows.map((r) => r.history[i]!))
  )
  const current = series[4]!
  const low = Math.min(...series),
    high = Math.max(...series)
  const change = (current / series[0]! - 1) * 100
  const [point, setPoint] = useState(4)
  const x = (i: number) => 5 + i * 72
  const y = (n: number) => 68 - ((n - low) * 58) / (high - low || 1)
  const path = series
    .map((n, i) => (i ? "L" : "M") + x(i) + " " + y(n))
    .join(" ")
  const rent = median(rows.map((r) => r.rent))
  const days = median(rows.map((r) => r.days))
  const quarters = ["2025 IV.", "2026 I.", "2026 II.", "2026 III.", "2026 IV."]
  const highest = rows.slice().sort((a, b) => b.growth - a.growth)[0]!
  const reference = median(market.map((r) => r.price))
  return (
    <div className="district-insights">
      <small>
        Fiktív adatok ·{" "}
        {rows.length === 1 ? "Lakások" : rows.length + " kerület mediánja"} ·
        2026 IV.
      </small>
      <div className="trend-value">
        <strong>{money(current * 1000)}/m²</strong>
        <span>{valueLabel("growth", change)} / év</span>
      </div>
      <div className="trend-plot" onPointerLeave={() => setPoint(4)}>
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
            aria-label={quarters[i] + " negyedév, " + money(n * 1000) + "/m²"}
            onPointerEnter={() => setPoint(i)}
            onClick={() => setPoint(i)}
            onFocus={() => setPoint(i)}
          />
        ))}
      </div>
      <div className="trend-label">
        {quarters[point]} negyedév · {money(series[point]! * 1000)}/m²
      </div>
      <dl>
        <div>
          <dt>Havi lakbér · 50 m²</dt>
          <dd>{money(rent * 1000)}</dd>
        </div>
        <div>
          <dt>Bruttó éves hozam¹</dt>
          <dd>{valueLabel("yield", (12 * rent * 100) / (50 * current))}</dd>
        </div>
        <div>
          <dt>Medián hirdetési idő</dt>
          <dd>{days} nap</dd>
        </div>
      </dl>
      <small>
        ¹ Tartós kiadás 12 hónapra, költség, adó és üresedés nélkül. A modell
        független a találatoktól.
      </small>
      <div className="area-note">
        <Orb size={22} />
        <p>
          {rows.length === 1 ? (
            current === reference ? (
              "A kerületi irányár megegyezik a budapesti kerületek mediánjával."
            ) : (
              <>
                A kerületi irányár és a budapesti kerületek mediánja közötti
                különbség{" "}
                <b>
                  {current > reference ? "+" : "−"}
                  {money(Math.abs(current - reference) * 1000)}/m²
                </b>
                .
              </>
            )
          ) : (
            <>
              A legmagasabb éves változás a mintában{" "}
              <b>{valueLabel("growth", highest.growth)}</b> ({highest.name}). A
              hozamot a vételár és a lakbér együtt alakítja.
            </>
          )}
        </p>
      </div>
    </div>
  )
}
