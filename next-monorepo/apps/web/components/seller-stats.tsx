import { useState } from "react"
import {
  Download,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  Eye,
  Heart,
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

const icons = [Eye, Heart, GitCompareArrows, MessagesSquare]
const date = (daysAgo: number, now: number) =>
  new Date(now - daysAgo * 86400000).toLocaleDateString("hu-HU", {
    month: "short",
    day: "numeric",
  })
function Activity({ ad, now }: { ad: Ad; now: number }) {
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
    return { name, count, series, previous, delta }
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
        <h2>Teljesítmény</h2>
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
              {days} nap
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
          A hirdetésed elkészült. Az első megtekintés után itt láthatod a
          forgalmat.
        </div>
      ) : (
        <>
          <div
            className="sales-plot"
            role="slider"
            tabIndex={0}
            aria-label={name + " naponta"}
            aria-valuemin={1}
            aria-valuemax={period}
            aria-valuenow={at + 1}
            aria-valuetext={date(period - 1 - at, now) + " " + series[at]}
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
                stroke="#6747d2"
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
                  {date(period - 1 - at, now)} · {series[at]}
                </span>
              </div>
            )}
          </div>
          <div className="sales-ticks">
            {[1, 0.75, 0.5, 0.25, 0].map((f) => (
              <span key={f}>
                {f ? date(Math.round(f * (period - 1)), now) : "Ma"}
              </span>
            ))}
          </div>
          <div className="sales-legend">
            <span>Utolsó {period} nap</span>
            {period !== 90 && <span>Előző {period} nap</span>}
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
  const {
    audience,
    current,
    buyers,
    meter,
    comparable,
    diff,
    target,
    preferences,
  } = demand(ad)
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
        <section className="sales-panel">
          <h2>Vevői kereslet</h2>
          <p>Az elmúlt 30 nap összesített keresései</p>
          <div className="sales-counts">
            <div>
              <strong>{amount(audience)}</strong>Aktív kereső
            </div>
            <div>
              <strong>{amount(current)}</strong>Árkereten belül
            </div>
          </div>
          <div className="sales-meter">
            <i style={{ width: (current / audience) * 100 + "%" }} />
          </div>
          <p>
            A környéken ilyen típusú és méretű ingatlant keresők{" "}
            {Math.round((current / audience) * 100)}%-ának fér bele az árba.
          </p>
          <div className="sales-rule">
            Következő 30 nap <b>~{amount(Math.round(current * 1.08))} vevő</b>
          </div>
        </section>
        <section className="sales-panel" id="price-test">
          <h2>Árpróba</h2>
          <p>Hány vevő keresésébe férne bele?</p>
          <div className="sales-counts">
            <strong>{price(cost)}</strong>
            <b aria-live="polite">
              {extra > 0 ? "+" : ""}
              {extra} vevő
            </b>
          </div>
          <input
            aria-label="Próbaár millió forintban"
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
            {amount(buyers(cost))} lehetséges vevő ezen az áron. A csúszka csak
            becslést mutat.
          </p>
          <div className="sales-rule">
            {confirm ? (
              <>
                <button onClick={() => review(false)}>Mégse</button>
                <button
                  onClick={() => {
                    save({ ...ad, cost: String(cost) })
                    review(false)
                  }}
                >
                  Mentés {price(cost)} áron
                </button>
              </>
            ) : (
              <>
                <button onClick={() => set(target)}>
                  {price(target)} kipróbálása
                </button>
                <button
                  disabled={cost === +ad.cost}
                  onClick={() => review(true)}
                >
                  Ár módosítása <MoveRight size={16} />
                </button>
              </>
            )}
          </div>
        </section>
        <section className="sales-panel">
          <h2>Árak a környéken</h2>
          <p>Hasonló méretű ingatlanok kínálati árai</p>
          <div className="sales-rule">
            Saját négyzetméterár <b>{money(meter)}</b>
          </div>
          <div className="sales-rule">
            Környékbeli medián <b>{money(comparable)}</b>
          </div>
          <p>
            {diff
              ? Math.abs(diff) +
                "%-kal " +
                (diff > 0 ? "drágább" : "olcsóbb") +
                " a környék mediánjánál."
              : "Az árad megegyezik a mediánnal."}
          </p>
        </section>
        <section className="sales-panel">
          <h2>Mit keresnek a vevők?</h2>
          <p>A pipa a hirdetésedben megadott jellemzőket jelöli.</p>
          {preferences.map(({ name, percent, has }) => (
            <div className="pref-row" key={name}>
              <span>
                {name}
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
          <h2>Érdeklődés 30 nap alatt</h2>
          <button className="inline" onClick={() => go("leads")}>
            Érdeklődők <MoveRight />
          </button>
        </div>
        <p>
          {views
            ? "A megtekintések " +
              amount(Math.round((saves / views) * 1000) / 10) +
              "%-a mentéshez vezetett. " +
              leads +
              " érdeklődő lépett kapcsolatba veled."
            : "Még nem érkezett megkeresés."}
        </p>
        <div className="sales-buttons">
          <button className="chip" onClick={() => exportReport(ad, now)}>
            <Download /> 90 napos riport · CSV
          </button>
        </div>
      </section>
    </>
  )
}
