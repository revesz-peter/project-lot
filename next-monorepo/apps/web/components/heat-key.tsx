import { layers, type Layer } from "@/lib/district-market"
import { useCopy } from "./language"

// Keep the deployed lavender scale, with intermediate shades for seven bins.
const spectrum = [
  "#ede7fc",
  "#dacefa",
  "#c9baf7",
  "#b29beb",
  "#977ddd",
  "#7050c8",
  "#503299",
]
const counts = ["#e7e7ec", spectrum[2], spectrum[3], spectrum[5]]
export function heatColor(i: number, n = 6) {
  return (n === 3 ? counts : spectrum)[i]!
}
export function darkTone(i: number, n: number) {
  return i >= (n === 3 ? 3 : 5)
}

export function HeatGradients({ id, stops }: { id: string; stops: number }) {
  return (
    <defs>
      {Array.from({ length: stops + 1 }, (_, i) => {
        const color = heatColor(i, stops)
        return (
          <linearGradient key={i} id={id + "-" + i} x2="100%" y2="100%">
            <stop stopColor={`color-mix(in srgb, ${color} 84%, #70acfa)`} />
            <stop offset=".54" stopColor={color} />
            <stop
              offset="1"
              stopColor={`color-mix(in srgb, ${color} 84%, #ee96d6)`}
            />
          </linearGradient>
        )
      })}
    </defs>
  )
}

export function heatIndex(n: number, breaks: number[]) {
  return breaks.filter((b) => n >= b).length
}
export function HeatKey({
  breaks,
  metric,
}: {
  breaks: number[]
  metric: Layer
}) {
  const t = useCopy()
  const unit =
    metric === "price"
      ? "M Ft/m²"
      : metric === "sold"
        ? t("e Ft/m²", "k Ft/m²")
        : metric === "rentMeter"
          ? t("Ft/m²/hó", "Ft/m²/month")
          : metric === "rent"
            ? t("e Ft/hó", "k Ft/month")
            : t(layers[metric].unit.trim())
  const tick = (n: number) =>
    (metric === "price" ? n / 1000 : n).toLocaleString("hu-HU", {
      maximumFractionDigits: 2,
    })
  return (
    <div className="heat-key">
      <div>
        <span>{t("Alacsony", "Low")}</span>
        <b>{unit}</b>
        <span>{t("Magas", "High")}</span>
      </div>
      <div className="heat-strip">
        {[...breaks, Infinity].map((n, i) => {
          const start = breaks[i - 1]
          const range =
            metric === "count"
              ? ["0", "1", "2", "3+"][i]
              : start === undefined
                ? "< " + tick(n)
                : n === Infinity
                  ? "≥ " + tick(start)
                  : tick(start) + " – < " + tick(n)
          return (
            <i
              key={i}
              style={{ background: heatColor(i, breaks.length) }}
              title={range + " " + unit}
            />
          )
        })}
      </div>
      <div className="heat-labels">
        {breaks.map((n, i) => (
          <span
            key={n}
            style={{ left: ((i + 1) * 100) / (breaks.length + 1) + "%" }}
          >
            {tick(n)}
          </span>
        ))}
      </div>
    </div>
  )
}
