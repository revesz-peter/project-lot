import { useCopy } from "./language"
import { DemandPreview } from "./demand-preview"
import { useState } from "react"
import {
  Download,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  Eye,
  Bookmark,
  GitCompareArrows,
  MessagesSquare,
  MoveRight,
} from "lucide-react"
import { amount, money, price } from "@/lib/homes"
import {
  activity,
  demand,
  metrics,
  total,
  type Ad,
  type Go,
} from "@/lib/seller"

const icons = [Eye, Bookmark, GitCompareArrows, MessagesSquare]
const date = (daysAgo: number, now: number, locale = "hu-HU") =>
  new Date(now - daysAgo * 86400000).toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
  })
function Activity({ ad, now }: { ad: Ad; now: number }) {
  const tr = useCopy()

  const day = (ago: number) => date(ago, now, tr("hu-HU", "en-GB"))
  const [period, choose] = useState(30)
  const [metric, select] = useState(0)
  const [hover, inspect] = useState<number>()
  const rows = metrics.map((name, i) => {
    const history = activity(ad, i)
    const series = history.slice(-period)
    const previous = history.slice(-2 * period, -period)
    const count = total(series)
    const old = total(previous)
    const delta = old ? Math.round((count / old - 1) * 100) : null
    return {
      name: tr(name, ["Views", "Saves", "Comparisons", "Enquiries"][i]),
      count,
      series,
      previous,
      delta,
    }
  })
  const { series, previous, name } = rows[metric]!
  const max = Math.max(...series, ...previous, 1)
  const step = Math.ceil(max / 4)
  const y = (v: number) => 180 - (168 * v) / (step * 4)
  const x = (i: number) => (i * 800) / (period - 1)
  function curve(values: number[]) {
    return values
      .map((v, i) => {
        if (!i) return "M0 " + y(v)
        const mid = x(i - 0.5)
        return (
          "C" +
          mid +
          " " +
          y(values[i - 1]!) +
          " " +
          mid +
          " " +
          y(v) +
          " " +
          x(i) +
          " " +
          y(v)
        )
      })
      .join(" ")
  }
  const at = Math.min(hover ?? period - 1, period - 1)
  const position = x(at) / 8 + "%"
  return (
    <section className="sales-panel performance">
      <div className="sales-line">
        <h2>{tr("Teljesítmény")}</h2>
        <div className="sales-switch">
          {[7, 30, 90].map((days) => (
            <button
              key={days}
              aria-pressed={period === days}
              onClick={() => {
                choose(days)
                inspect(undefined)
              }}
            >
              {days} {tr("nap")}
            </button>
          ))}
        </div>
      </div>
      <div className="measures">
        {rows.map(({ name, count, delta }, i) => {
          const Icon = icons[i]!
          return (
            <button
              key={name}
              onClick={() => select(i)}
              aria-pressed={metric === i}
            >
              <span>
                <Icon size={16} />
                {name}
              </span>
              <strong>{amount(count)}</strong>
              {delta !== null && (
                <small data-down={delta < 0}>
                  {delta >= 0 ? (
                    <ArrowUpRight size={14} />
                  ) : (
                    <ArrowDownRight size={14} />
                  )}
                  {Math.abs(delta)}%
                </small>
              )}
            </button>
          )
        })}
      </div>
      {ad.seed === undefined ? (
        <div className="sales-empty">
          {tr(
            "A hirdetésed elkészült. Az első megtekintés után itt láthatod a forgalmat.",
            "Your listing is ready. Views will appear here."
          )}
        </div>
      ) : (
        <>
          <div
            className="sales-plot"
            role="slider"
            tabIndex={0}
            aria-label={name + tr(" naponta", " per day")}
            aria-valuemin={1}
            aria-valuemax={period}
            aria-valuenow={at + 1}
            aria-valuetext={day(period - 1 - at) + " " + series[at]}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault()
                inspect(
                  Math.max(
                    0,
                    Math.min(period - 1, at + (e.key === "ArrowRight" ? 1 : -1))
                  )
                )
              }
            }}
            onFocus={() => inspect(at)}
            onBlur={() => inspect(undefined)}
            onPointerLeave={() => inspect(undefined)}
            onPointerMove={(e) => {
              const b = e.currentTarget.getBoundingClientRect()
              inspect(
                Math.max(
                  0,
                  Math.round(((e.clientX - b.left) / b.width) * (period - 1))
                )
              )
            }}
          >
            {[0, 1, 2, 3, 4].map((v) => (
              <div
                key={v}
                className="sales-gridline"
                style={{ top: y(v * step) / 1.9 + "%" }}
              >
                <span>{v * step}</span>
              </div>
            ))}
            <svg
              viewBox="0 0 800 190"
              preserveAspectRatio="none"
              aria-hidden="true"
              key={period + "-" + metric}
              className="sales-curve"
            >
              <defs>
                <linearGradient id="sales-stroke">
                  <stop stopColor="var(--prism-blue)" />
                  <stop offset=".5" stopColor="var(--prism-violet)" />
                  <stop offset="1" stopColor="var(--prism-pink)" />
                </linearGradient>
                <linearGradient id="sales-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="var(--lea-chart)" stopOpacity=".18" />
                  <stop
                    offset="1"
                    stopColor="var(--lea-chart)"
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>
              {period !== 90 && (
                <path
                  d={curve(previous)}
                  stroke="#bdbac6"
                  strokeDasharray="4 5"
                  strokeWidth="1.5"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <path
                d={curve(series) + " L800 180 H0 Z"}
                fill="url(#sales-fill)"
              />
              <path
                d={curve(series)}
                stroke="url(#sales-stroke)"
                strokeWidth="2.4"
                fill="none"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <i
              className="sales-point"
              style={{ left: position, top: y(series[at]!) / 1.9 + "%" }}
            />
            {hover !== undefined && (
              <div className="sales-hair" style={{ left: position }}>
                <span
                  style={{
                    transform:
                      at < period * 0.25
                        ? "none"
                        : at > period * 0.75
                          ? "translateX(-100%)"
                          : "translateX(-50%)",
                  }}
                >
                  {day(period - 1 - at)} · {series[at]}
                </span>
              </div>
            )}
          </div>
          <div className="sales-ticks">
            {[1, 0.75, 0.5, 0.25, 0].map((f) => (
              <span key={f}>
                {f ? day(Math.round(f * (period - 1))) : tr("Ma")}
              </span>
            ))}
          </div>
          <div className="sales-legend">
            <span>
              {tr("Utolsó")} {period} {tr("nap")}
            </span>
            {period !== 90 && (
              <span>
                {tr("Előző")} {period} {tr("nap")}
              </span>
            )}
          </div>
        </>
      )}
    </section>
  )
}

function exportReport(ad: Ad, now: number) {
  const rows = metrics.map((_, i) => activity(ad, i))
  const data = Array.from({ length: 90 }, (_, i) => [
    date(89 - i, now),
    ...rows.map((row) => row[i]),
  ])
  const csv = [["Nap", ...metrics], ...data]
    .map((row) => row.join(";"))
    .join("\r\n")
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" })
  )
  const link = document.createElement("a")
  link.href = url
  link.download = "ingatlan1-" + ad.id + ".csv"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function SellerStats({
  ad,
  now,
  go,
  save,
}: {
  ad: Ad
  now: number
  go: Go
  save: (ad: Ad) => void
}) {
  const tr = useCopy()

  const { current, buyers, meter, comparable, diff, target, preferences } =
    demand(ad)
  const [cost, set] = useState(+ad.cost)
  const extra = buyers(cost) - current
  const [confirm, review] = useState(false)
  const views = total(activity(ad, 0).slice(-30))
  const saves = total(activity(ad, 1).slice(-30))
  const leads = total(activity(ad, 3).slice(-30))
  return (
    <>
      <Activity ad={ad} now={now} />
      <div className="sales-pair">
        <DemandPreview ad={ad} trial={cost} />
        <section className="sales-panel" id="price-test">
          <h2>{tr("Árpróba")}</h2>
          <p>{tr("Hány vevő keresésébe férne bele?")}</p>
          <div className="sales-counts">
            <strong>{price(cost)}</strong>
            <b aria-live="polite">
              {extra > 0 ? "+" : ""}
              {extra} {tr("vevő")}
            </b>
          </div>
          <input
            aria-label={tr("Próbaár millió forintban")}
            type="range"
            min={Math.max(0.1, Math.floor(+ad.cost * 8) / 10)}
            max={Math.ceil(+ad.cost * 11) / 10}
            value={cost}
            step=".1"
            onChange={(e) => {
              set(+e.target.value)
              review(false)
            }}
          />
          <p>
            {tr(
              amount(buyers(cost)) +
                " lehetséges vevő ezen az áron. A csúszka csak becslést mutat.",
              amount(buyers(cost)) +
                " possible buyers at this price. The slider shows an estimate."
            )}
          </p>
          <div className="sales-rule">
            {confirm ? (
              <>
                <button onClick={() => review(false)}>{tr("Mégse")}</button>
                <button
                  onClick={() => {
                    save({ ...ad, cost: String(cost) })
                    review(false)
                  }}
                >
                  {tr(`Mentés ${price(cost)} áron`, `Save at ${price(cost)}`)}
                </button>
              </>
            ) : (
              <>
                <button onClick={() => set(target)}>
                  {tr(`${price(target)} kipróbálása`, `Try ${price(target)}`)}
                </button>
                <button
                  disabled={cost === +ad.cost}
                  onClick={() => review(true)}
                >
                  {tr("Ár módosítása")} <MoveRight size={16} />
                </button>
              </>
            )}
          </div>
        </section>
        <section className="sales-panel">
          <h2>{tr("Árak a környéken")}</h2>
          <p>
            {tr(
              "Hasonló méretű ingatlanok kínálati árai",
              "Asking prices of similar-sized homes"
            )}
          </p>
          <div className="sales-rule">
            {tr("Saját négyzetméterár")} <b>{money(meter)}</b>
          </div>
          <div className="sales-rule">
            {tr("Környékbeli medián")} <b>{money(comparable)}</b>
          </div>
          <p>
            {diff
              ? tr(
                  Math.abs(diff) +
                    "%-kal " +
                    (diff > 0 ? "drágább" : "olcsóbb") +
                    " a környék mediánjánál.",
                  Math.abs(diff) +
                    "% " +
                    (diff > 0 ? "above" : "below") +
                    " the local median."
                )
              : tr("Az árad megegyezik a mediánnal.")}
          </p>
        </section>
        <section className="sales-panel">
          <h2>{tr("Mit keresnek a vevők?")}</h2>
          <p>
            {tr(
              "A pipa a hirdetésedben megadott jellemzőket jelöli.",
              "Ticks mark features included in your listing."
            )}
          </p>
          {preferences.map(({ name, percent, has }) => (
            <div className="pref-row" key={name}>
              <span>
                {tr(name)}
                {has && <Check size={14} />}
              </span>
              <div className="sales-meter">
                <i style={{ width: percent + "%" }} />
              </div>
              {percent}%
            </div>
          ))}
        </section>
      </div>
      <section className="sales-panel">
        <div className="sales-line">
          <h2>{tr("Érdeklődés 30 nap alatt", "Interest over 30 days")}</h2>
          <button className="inline" onClick={() => go("leads")}>
            {tr("Érdeklődők")} <MoveRight />
          </button>
        </div>
        <p>
          {views
            ? tr(
                "A megtekintések " +
                  amount(Math.round((saves / views) * 1000) / 10) +
                  "%-a mentéshez vezetett. " +
                  leads +
                  " érdeklődő lépett kapcsolatba veled.",
                amount(Math.round((saves / views) * 1000) / 10) +
                  "% of views led to a save. " +
                  leads +
                  " people contacted you."
              )
            : tr("Még nem érkezett megkeresés.")}
        </p>
        <div className="sales-buttons">
          <button className="chip" onClick={() => exportReport(ad, now)}>
            <Download /> {tr("90 napos riport · CSV", "90-day report · CSV")}
          </button>
        </div>
      </section>
    </>
  )
}
