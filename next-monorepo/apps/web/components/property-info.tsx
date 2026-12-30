import { useCopy } from "./language"
import { Building2, Footprints, Thermometer, History } from "lucide-react"
import type { ReactNode } from "react"
import {
  homePrice,
  rentAmount,
  depositAmount,
  type Home,
  money,
  price,
} from "@/lib/homes"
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
  const tr = useCopy()
  return (
    <section className="property-facts">
      <h3>
        {icon}
        {tr(title)}
      </h3>
      <dl>
        {rows.map(([key, value]) => (
          <div key={key}>
            <dt>{tr(key)}</dt>
            <dd>{tr(String(value))}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function PropertyInfo({ home: h }: { home: Home }) {
  const tr = useCopy()

  const d = h.details
  const yes = (value: boolean) => (value ? "Van" : "Nincs")
  const walk = (minutes: number) => minutes + " perc séta"
  const change = d.originalPrice
    ? Math.round((d.originalPrice - h.price) * 1e6)
    : 0
  return (
    <>
      <h2>
        {h.lease ? tr("Kiadó") : tr("Eladó")} {tr(h.kind).toLowerCase()}
      </h2>
      <p>{tr(h.text)}</p>
      {h.custom && <p>{h.features?.join(" · ")}</p>}
      <div className="property-sections">
        {!h.custom && (
          <Facts
            icon={<Building2 />}
            title={tr("Épület és kialakítás")}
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
        )}
        {(!h.custom || h.lease) && (
          <Facts
            icon={<Thermometer />}
            title={tr("Energia és fenntartás")}
            rows={[
              ...(!h.custom
                ? ([
                    ["Fűtés", d.heating],
                    ["Energetikai besorolás", d.energy],
                    ["Hőszigetelés", d.insulation],
                    ["Klíma", yes(d.cooling)],
                  ] as [string, string][])
                : []),
              ["Átlagos rezsi", money(h.utilities) + "/hó"],
              ["Közös költség", money(h.common) + "/hó"],
              ["Havi kiadás", money(monthly(h))],
              ["Éves becslés", money(monthly(h) * 12)],
            ]}
          />
        )}
        {!h.custom && (
          <Facts
            icon={<Footprints />}
            title={tr("Környék és közlekedés")}
            rows={[
              ["Parkolás", d.parking],
              [d.transit + "megálló", walk(d.stopWalk)],
              ["Metró", h.metro ? walk(h.metro) : "Nincs adat"],
              ["Élelmiszerbolt", walk(d.shopWalk)],
            ]}
          />
        )}
        {h.lease ? (
          <Facts
            icon={<History />}
            title={tr("Bérleti feltételek")}
            rows={[
              ["Lakbér", homePrice(h)],
              ["Kaució", h.lease.deposit + " hó · " + money(depositAmount(h))],
              [
                "Első lakbér és kaució",
                money(rentAmount(h) + depositAmount(h)),
              ],
              ["Minimum időtartam", h.lease.months + " hónap"],
              ["Költözhető", d.available],
              ["Bútorozottság", h.lease.furnished],
              ["Kisállat", h.lease.pets ? "Hozható" : "Nem hozható"],
            ]}
          />
        ) : h.custom ? null : (
          <Facts
            icon={<History />}
            title={tr("Hirdetés és árváltozás")}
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
        )}
      </div>
      <p className="note">
        {h.liveVersion
          ? tr(
              "A hirdető által megadott adatok.",
              "Information supplied by the advertiser."
            )
          : h.lease
            ? tr(
                "Mintaadatok. A becsült havi összeg a lakbért, a közös költséget és a rezsit tartalmazza.",
                "Sample data. The estimated monthly total includes rent, building charges and utilities."
              )
            : tr(
                "Mintaadatok és illusztrációs fotók. A költségek a rezsit és a közös költséget tartalmazzák, hiteltörlesztés nélkül. Az árváltozás a hirdetés irányárára vonatkozik.",
                "Sample data and illustrative photos. Costs include utilities and building charges, not loan payments. Price changes refer to the asking price."
              )}
      </p>
    </>
  )
}
