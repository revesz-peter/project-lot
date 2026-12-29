import { useCopy } from "./language"
import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import {
  homePrice,
  rentAmount,
  money,
  perMeter,
  price,
  type Home,
} from "@/lib/homes"
import { monthly } from "@/lib/lea"

// Tailark Veil Stats 2, with one selectable column per matching listing.
export default function Stats({
  items,
  open,
}: {
  items: Home[]
  open: (home: Home) => void
}) {
  const tr = useCopy()

  const [picked, pick] = useState<string>()
  if (items.length < 2) return null
  const sorted = [...items].sort((a, b) => a.price - b.price)
  const selected = sorted.find((h) => h.id === picked) ?? sorted[0]!
  const highest = sorted[sorted.length - 1]!.price
  const mean = (get: (h: Home) => number) =>
    items.reduce((sum, h) => sum + get(h), 0) / items.length
  const rent = !!selected.lease
  const stats: [string,string][] = rent
    ? [
        ["Átlagos lakbér", money(mean(rentAmount)) + "/hó"],
        ["Átlagos lakbér/m²", money(mean(perMeter)) + "/m²"],
        ["Becsült havi összeg", money(mean(monthly))],
      ]
    : [
        ["Átlagos irányár", price(Math.round(mean((h) => h.price) * 10) / 10)],
        ["Átlagos négyzetméterár", money(mean(perMeter)) + "/m²"],
        ["Átlagos havi fenntartás", money(mean(monthly))],
      ]
  return (
    <section
      className={
        "price-stats @container bg-background" +
        (items.length === 2 ? " two-homes" : "")
      }
      aria-labelledby="sample-heading"
    >
      <h2 id="sample-heading">{tr("Árak a találatok között")}</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {tr(
          `A számítás ${items.length} hirdetésen alapul. A havi összeg ${rent ? "a lakbért, " : ""}a rezsit és a közös költséget tartalmazza.`,
          `Based on ${items.length} listings. Monthly costs include ${rent ? "rent, " : ""}utilities and building charges.`
        )}
      </p>
      <dl className="mt-5 grid gap-x-4 text-[13px] @xl:grid-cols-3">
        {stats.map(([label, value]) => (
          <div
            className="flex flex-wrap items-center justify-between gap-1 border-t py-3 @xl:block"
            key={label}
          >
            <dt className="text-muted-foreground">{tr(label)}</dt>
            <dd className="text-base font-medium text-foreground @xl:text-xl">
              {tr(value)}
            </dd>
          </div>
        ))}
      </dl>
      {items.length === 2 ? (
        <div className="border-t pt-2">
          {sorted.map((h) => (
            <button
              type="button"
              className="price-link"
              key={h.id}
              onClick={() => open(h)}
            >
              <span>{h.area}</span>
              <span className="price-track">
                <span style={{ width: (h.price / highest) * 100 + "%" }} />
              </span>
              <b>{tr(homePrice(h))}</b>
              <ArrowUpRight size={16} />
            </button>
          ))}
        </div>
      ) : (
        <div className="border-t pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              {rent ? tr("Lakbér") : tr("Irányár")} {tr("növekvő sorrendben")}
            </span>
            <button
              type="button"
              className="inline hover:underline"
              onClick={() => open(selected)}
              aria-live="polite"
            >
              {selected.area} · {tr(homePrice(selected))} <ArrowUpRight />
            </button>
          </div>
          <div className="price-scroll">
            <div
              className="price-columns"
              style={{ minWidth: sorted.length * 36 }}
            >
              <div className="flex h-32 items-end justify-between gap-1 border-b pt-3">
                {sorted.map((h) => (
                  <button
                    type="button"
                    key={h.id}
                    className="group flex h-full flex-1 items-end justify-center"
                    aria-label={h.area + " – " + tr(homePrice(h))}
                    data-highlight={selected === h}
                    title={h.area + tr(" megnyitása")}
                    onMouseEnter={() => pick(h.id)}
                    onClick={() => open(h)}
                    onFocus={() => pick(h.id)}
                  >
                    <span
                      className="w-full max-w-24 rounded-t-md bg-foreground/10 transition-colors group-data-[highlight=true]:bg-primary"
                      style={{ height: (h.price / highest) * 100 + "%" }}
                    />
                  </button>
                ))}
              </div>
              <div className="chart-key">
                <span>{tr(homePrice(sorted[0]!))}</span>
                <span>{tr(homePrice(sorted.at(-1)!))}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
