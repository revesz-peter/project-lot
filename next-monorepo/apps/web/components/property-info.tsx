import { Building2, Footprints, Thermometer, History } from "lucide-react"
import type { ReactNode } from "react"
import { type Home, money, price } from "@/lib/homes"
import { monthly } from "@/lib/lea"

function Facts({
  icon,
  title,
  rows,
}: {
  icon: ReactNode
  title: string
  rows: [string, string | number][]
}) {
  return (
    <section className="property-facts">
      <h3>
        {icon}
        {title}
      </h3>
      <dl>
        {rows.map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function PropertyInfo({ home: h }: { home: Home }) {
  const d = h.details
  const yes = (value: boolean) => (value ? "Van" : "Nincs")
  const walk = (minutes: number) => minutes + " perc séta"
  const change = d.originalPrice
    ? Math.round((d.originalPrice - h.price) * 1e6)
    : 0
  return (
    <>
      <h2>Eladó {h.kind.toLowerCase()}</h2>
      <p>{h.text}</p>
      <div className="property-sections">
        <Facts
          icon={<Building2 />}
          title="Épület és kialakítás"
          rows={[
            ["Állapot", d.condition],
            ["Építés éve", d.built],
            ["Építőanyag", d.material],
            ["Épület szintjei", d.levels],
            ["Fürdőszobák", d.bathrooms],
            ["Tájolás", d.orientation],
            ["Kilátás", d.view],
            ["Akadálymentes", d.accessible ? "Igen" : "Nem"],
          ]}
        />
        <Facts
          icon={<Thermometer />}
          title="Energia és fenntartás"
          rows={[
            ["Fűtés", d.heating],
            ["Energetikai besorolás", d.energy],
            ["Hőszigetelés", d.insulation],
            ["Klíma", yes(d.cooling)],
            ["Átlagos rezsi", money(h.utilities) + "/hó"],
            ["Közös költség", money(h.common) + "/hó"],
            ["Havi kiadás", money(monthly(h))],
            ["Éves becslés", money(monthly(h) * 12)],
          ]}
        />
        <Facts
          icon={<Footprints />}
          title="Környék és közlekedés"
          rows={[
            ["Parkolás", d.parking],
            [d.transit + "megálló", walk(d.stopWalk)],
            ["Metró", h.metro ? walk(h.metro) : "Nincs adat"],
            ["Élelmiszerbolt", walk(d.shopWalk)],
          ]}
        />
        <Facts
          icon={<History />}
          title="Hirdetés és árváltozás"
          rows={[
            ["Költözhető", d.available],
            ["Meghirdetve", d.listedDays + " napja"],
            ["Eredeti irányár", price(d.originalPrice ?? h.price)],
            [
              "Árváltozás",
              change
                ? "−" + money(change) + " · " + d.changedDays + " napja"
                : "Nem változott",
            ],
          ]}
        />
      </div>
      <p className="note">
        Mintaadatok és illusztrációs fotók. A költségek a rezsit és a közös
        költséget tartalmazzák, hiteltörlesztés nélkül. Az árváltozás a hirdetés
        irányárára vonatkozik.
      </p>
    </>
  )
}
