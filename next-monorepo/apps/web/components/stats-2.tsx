import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { money, perMeter, price, type Home } from "@/lib/homes"
import { monthly } from "@/lib/lea"

// Tailark Veil Stats 2, with one selectable column per matching listing.
export default function Stats({
  items,
  open,
}: {
  items: Home[]
  open: (home: Home) => void
}) {
  const [picked, pick] = useState<string>()
  if (items.length < 2) return null
  const sorted = [...items].sort((a, b) => a.price - b.price)
  const selected = sorted.find((h) => h.id === picked) ?? sorted[0]!
  const highest = sorted[sorted.length - 1]!.price
  const mean = (get: (h: Home) => number) =>
    items.reduce((sum, h) => sum + get(h), 0) / items.length
  const stats = [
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
      <h2 id="sample-heading">Árak a találatok között</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        A számítás {items.length} mintahirdetésen alapul. A havi összeg a rezsit
        és a közös költséget tartalmazza.
      </p>
      <dl className="mt-5 grid gap-x-4 text-[13px] @xl:grid-cols-3">
        {stats.map(([label, value]) => (
          <div
            className="flex flex-wrap items-center justify-between gap-1 border-t py-3 @xl:block"
            key={label}
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-base font-medium text-foreground @xl:text-xl">
              {value}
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
              <b>{price(h.price)}</b>
              <ArrowUpRight size={16} />
            </button>
          ))}
        </div>
      ) : (
        <div className="border-t pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              Irányár növekvő sorrendben
            </span>
            <button
              type="button"
              className="inline hover:underline"
              onClick={() => open(selected)}
              aria-live="polite"
            >
              {selected.area} · {price(selected.price)} <ArrowUpRight />
            </button>
          </div>
          <div className="flex h-32 items-end justify-between gap-1 border-b pt-3">
            {sorted.map((h) => (
              <button
                type="button"
                key={h.id}
                className="group flex h-full flex-1 items-end justify-center"
                aria-label={h.area + " – " + price(h.price)}
                data-highlight={selected === h}
                title={h.area + " megnyitása"}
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
            <span>{price(sorted[0]!.price)}</span>
            <span>{price(highest)}</span>
          </div>
        </div>
      )}
    </section>
  )
}
