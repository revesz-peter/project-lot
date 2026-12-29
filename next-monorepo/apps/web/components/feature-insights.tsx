import { useCopy } from "./language"
import { useState, type ReactNode } from "react"
import Image from "next/image"
import { Check, Dot, Mail } from "lucide-react"
import { CardContent, CardFooter } from "@workspace/ui/components/card"
import { activity, demand, metrics, sample, total } from "@/lib/seller"
import { homes, money, photo, price } from "@/lib/homes"
import { monthly } from "@/lib/lea"
import { matches } from "@/lib/search"
import { FloorPlan } from "./floor-plan"
import { market, valueLabel } from "@/lib/district-market"
import regions from "@/lib/regions.json"
import { lanes, type Stage } from "@/lib/board"
import { Orb } from "./brand"

const ad = sample(0)
const {
  audience,
  current,
  buyers,
  target,
  preferences,
  comparable,
  meter,
  diff: premium,
} = demand(ad)
const asking = Number(ad.cost)
const saved = [homes[0]!, homes[2]!, homes[4]!]

function Insight({ children, note }: { children: ReactNode; note: ReactNode }) {
  return (
    <>
      <CardContent className="story-content">{children}</CardContent>
      <CardFooter className="story-insight" aria-live="polite">
        <Orb size={30} />
        <p>
          <strong>Lea</strong> {note}
        </p>
      </CardFooter>
    </>
  )
}

function Choices({
  labels,
  selected,
  choose,
  label,
}: {
  labels: readonly string[]
  selected: number
  choose: (i: number) => void
  label: string
}) {
  return (
    <div className="story-choices" role="group" aria-label={label}>
      {labels.map((text, i) => (
        <button
          type="button"
          key={text}
          aria-pressed={i === selected}
          onClick={() => choose(i)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function MarketDemand() {
  const tr = useCopy()

  const [choice, choose] = useState(1)
  const prices = [target, asking, asking + 5]
  const amount = prices[choice]!
  const count = buyers(amount)
  const diff = count - current
  const change = buyers(target) - current
  const note =
    diff === 0 ? (
      <>
        A {price(asking)}-os irányár a keresők{" "}
        {Math.round((100 * current) / audience)}%-ának fér bele a keretébe. Ha{" "}
        {price(target)} az irányár, <b>{change} további vevő</b> keretébe férne
        bele a lakás.
      </>
    ) : (
      <>
        A keresők <b>{Math.round((count / audience) * 100)}%-ának</b> fér bele
        ez az ár. A {price(asking)}-os irányárhoz képest{" "}
        {diff > 0
          ? "további " + diff + " vevőt érhetsz el."
          : Math.abs(diff) + " vevő keretéből esne ki a lakás."}
      </>
    )
  return (
    <Insight note={note}>
      <div className="story-pair">
        <div>
          <b>{audience}</b>aktív kereső
        </div>
        <div>
          <b>{count}</b>potenciális vevő
        </div>
      </div>
      <div
        className="demand-field"
        role="img"
        aria-label={
          audience +
          " aktív kereső közül " +
          count +
          " vevő keretébe fér bele a lakás."
        }
      >
        {Array.from({ length: audience }, (_, i) => (
          <i key={i} data-match={i < count} />
        ))}
      </div>
      <div className="story-key">
        <span>{tr("Belefér a keretbe")}</span>
        <span>{tr("Keret felett")}</span>
      </div>
      <div className="story-interact">
        <span>{tr("Próbálj ki más árat")}</span>
        <Choices
          label={tr("Irányár")}
          selected={choice}
          choose={choose}
          labels={prices.map(price)}
        />
      </div>
    </Insight>
  )
}

export function Preferences() {
  return (
    <Insight
      note={
        <>
          <b>A keresők háromnegyede erkélyt szeretne.</b> A 7 m²-es erkélyt már
          a második fotón megmutatnám. A liftet is jelöld be, hogy az arra
          szűrők is megtaláljanak.
        </>
      }
    >
      <p className="story-context">
        A {audience} kereső közül ennyien jelölték meg az egyes igényeket. Egy
        vevő több szempontot is választhatott.
      </p>
      <div className="story-bars">
        {preferences.map(({ name, percent, has }) => (
          <div key={name}>
            <div>
              <span>
                {name}
                {has && <Check size={15} aria-label="Megvan" />}
              </span>
              <b>{percent}%</b>
            </div>
            <div className="story-track">
              <i style={{ width: percent + "%" }} />
            </div>
          </div>
        ))}
      </div>
    </Insight>
  )
}

const results = metrics.map((name, i) => {
  const values = activity(ad, i)
  const recent = values.slice(-30)
  const count = total(recent)
  const prev = total(values.slice(-60, -30))
  return { name, recent, count, prev }
})
export function Performance() {
  const tr = useCopy()

  const [choice, choose] = useState(0)
  const { recent, count, prev, name } = results[choice]!
  const scale = Math.max(...recent)
  return (
    <Insight
      note={
        <>
          A {results[0]!.count} megtekintésre{" "}
          <b>
            {results[1]!.count} mentés és {results[3]!.count} megkeresés
          </b>{" "}
          jutott. Mielőtt kiemelést indítasz, hívd vissza az érdeklődőket, és
          egyeztess velük a megtekintésről.
        </>
      }
    >
      <div className="story-metrics" role="group" aria-label={tr("Mutató")}>
        {results.map((r, i) => (
          <button
            key={r.name}
            type="button"
            onClick={() => choose(i)}
            aria-pressed={i === choice}
          >
            <b>{r.count}</b>
            {r.name}
          </button>
        ))}
      </div>
      <div
        className="story-histogram"
        role="img"
        aria-label={name + tr(" naponta, összesen ") + count}
      >
        {recent.map((n, i) => (
          <i
            key={i}
            title={n + " " + name.toLowerCase()}
            style={{ height: Math.max((n / scale) * 100, 1) + "%" }}
          />
        ))}
      </div>
      <div className="story-axis">
        <span>{tr("30 napja")}</span>
        <span>{tr("Ma")}</span>
      </div>
      <p className="story-context">
        <b>+{Math.round(100 * (count / prev - 1))}%</b> az előző 30 naphoz
        képest ({prev} → {count})
      </p>
    </Insight>
  )
}

export function CompareHomes() {
  const tr = useCopy()

  const [choice, choose] = useState(0)
  const values = saved.map((h) => (choice ? h.price : monthly(h)))
  const low = Math.min(...values)
  const high = Math.max(...values)
  const difference = choice ? price(high - low) : money((high - low) * 12)
  return (
    <Insight
      note={
        <>
          A kelenföldi lakással{" "}
          {choice ? "a vételáron" : "a fenntartáson évente"}{" "}
          <b>{difference} a megtakarításod</b>. Lágymányoson viszont eggyel több
          szobád lenne.
        </>
      }
    >
      <Choices
        label={tr("Összehasonlítás")}
        labels={["Havi fenntartás", "Vételár"]}
        choose={choose}
        selected={choice}
      />
      <div className="story-homes">
        {saved.map((h, i) => (
          <div key={h.id}>
            <Image
              unoptimized
              width={64}
              height={48}
              src={photo(h.photos[0]!)}
              alt=""
            />
            <div>
              <div>
                <span>{h.area}</span>
                <b>{choice ? price(values[i]!) : money(values[i]!)}</b>
              </div>
              <div className="story-track">
                <i style={{ width: (values[i]! / high) * 100 + "%" }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Insight>
  )
}

export function SearchWatch() {
  const tr = useCopy()

  const [choice, choose] = useState(1)
  const prices = [70, 85, 115]
  const nearby = homes.filter((h) =>
    matches(h, { place: "Buda", kind: "Lakás", balcony: true })
  )
  const found = nearby.filter((h) => h.price <= prices[choice]!)
  return (
    <Insight
      note={
        <>
          {choice === 0 ? (
            <>
              A kelenföldi lakás <b>2 M Ft-tal a kereted alatt</b> van. A metró
              5 perc séta, de lift nincs. Ezt érdemes mérlegelni a bejárás
              előtt.
            </>
          ) : (
            <>
              Ha fontos a lift, <b>Lágymányost nézném meg először.</b> A
              kelenföldi lakás olcsóbb, de ott lépcsőzni kell. Mindkét lakást
              elmentheted a tábládra.
            </>
          )}
        </>
      }
    >
      <div className="story-interact">
        <span>{tr("Árhatár")}</span>
        <Choices
          label={tr("Árhatár")}
          labels={prices.map(price)}
          selected={choice}
          choose={choose}
        />
      </div>
      <div className="story-watch">
        <b>{found.length}</b> {tr("megfelelő lakás")}
      </div>
      <div className="story-homes">
        {nearby.map((h) => (
          <div key={h.id} data-excluded={!found.includes(h)}>
            <Image
              unoptimized
              width={64}
              height={48}
              src={photo(h.photos[0]!)}
              alt=""
            />
            <div>
              <div>
                <span>{h.area}</span>
                <b>{price(h.price)}</b>
              </div>
              <small>
                {h.size} m² · {h.rooms} {tr("szoba")}
              </small>
            </div>
            {found.includes(h) ? (
              <Check size={18} aria-label={tr("Megfelel")} />
            ) : (
              <Dot size={18} aria-label={tr("Keret felett")} />
            )}
          </div>
        ))}
      </div>
    </Insight>
  )
}

export function PriceAdvice() {
  const tr = useCopy()

  const median = Math.round((comparable * Number(ad.size)) / 1e5) / 10
  const [goal, choose] = useState(0)
  const cost = goal ? target : median
  return (
    <Insight
      note={
        goal ? (
          <>
            Ha {price(asking - cost)}-tal csökkented az árat,{" "}
            <b>{buyers(cost) - current} további kereső</b> keretébe férne bele a
            lakás. Először a köztes, {price(median)}-os árat próbálnám ki.
          </>
        ) : (
          <>
            A lakás négyzetméterára{" "}
            <b>{premium}%-kal magasabb a környék mediánjánál.</b> A medián áron{" "}
            {buyers(median) - current} új vevőt érnél el. Ha tartanád az árat,
            mutasd meg a felújítást és a kerti kilátást.
          </>
        )
      }
    >
      <Choices
        label={tr("Eladási cél")}
        labels={["Környék árai", "Több érdeklődő"]}
        selected={goal}
        choose={choose}
      />
      <div className="story-bars">
        {[
          { amount: asking, label: "Jelenlegi irányár", unit: meter },
          {
            amount: cost,
            label: goal ? "Alacsonyabb irányár" : "Környékbeli medián",
            unit: goal
              ? Math.round((cost * 1e6) / Number(ad.size))
              : comparable,
          },
        ].map(({ amount, label, unit }) => (
          <div key={label}>
            <div>
              <span>{label}</span>
              <b>{price(amount)}</b>
            </div>
            <div className="story-track">
              <i style={{ width: (buyers(amount) / audience) * 100 + "%" }} />
            </div>
            <small>
              {money(unit)}/m² · {buyers(amount)} vevő a {audience} keresőből
            </small>
          </div>
        ))}
      </div>
    </Insight>
  )
}

export function AlertMail() {
  return (
    <Insight
      note={
        <>
          <b>A lágymányosi lakást tenném előre.</b> Belefér a 85 milliós
          keretedbe, van lift és egy külön dolgozószobát is kialakíthatsz. A
          metró 6 perc séta.
        </>
      }
    >
      <div className="mail-example">
        <header>
          <Mail size={17} /> ingatlan1 <small>Ma 08:00</small>
        </header>
        <h3>Két új erkélyes lakás Budán</h3>
        <p>XI. kerület · 85 M Ft-ig · legalább 2 szoba</p>
        <div className="story-homes">
          {[homes[0]!, homes[4]!].map((h) => (
            <div key={h.id}>
              <Image
                unoptimized
                width={64}
                height={48}
                src={photo(h.photos[0]!)}
                alt=""
              />
              <div>
                <div>
                  <span>{h.area}</span>
                  <b>{price(h.price)}</b>
                </div>
                <small>
                  {h.size} m² · {h.rooms} szoba · {h.balcony} m² erkély
                </small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Insight>
  )
}

export function DistrictExample() {
  const tr = useCopy()

  const [choice, choose] = useState(0)
  const options = market.filter((row) =>
    ["XI. kerület", "XIII. kerület", "XIV. kerület"].includes(row.name)
  )
  const selected = options[choice]!
  const size = Math.floor(85000 / selected.price)
  return (
    <Insight
      note={
        <>
          A megadott keretből a kerületi irányár alapján nagyjából{" "}
          <b>{size} m²</b> jön ki. A térképen egyszerre több kerületet is
          kijelölhetsz a kereséshez.
        </>
      }
    >
      <Choices
        label={tr("Budapesti kerület")}
        labels={options.map((item) => item.name)}
        selected={choice}
        choose={choose}
      />
      <div className="district-example">
        <div>
          <svg
            viewBox={regions.budapest.viewBox}
            role="img"
            aria-label={"Budapest, kijelölve a " + selected.name}
          >
            {regions.budapest.areas.map((area) => (
              <path
                key={area.name}
                d={area.path}
                stroke="#fff"
                strokeWidth="2"
                fill={
                  area.name === selected.name
                    ? "var(--lea-accent)"
                    : options.some((item) => item.name === area.name)
                      ? "#cdc0fb"
                      : "#e9e7ef"
                }
              />
            ))}
          </svg>
          <small>geoBoundaries · OpenStreetMap (ODbL)</small>
        </div>
        <div aria-live="polite">
          <b>{size} m²</b>
          <span>{money(selected.price * 1000)}/m²</span>
          <span>{valueLabel("growth", selected.growth)} 12 hét alatt</span>
        </div>
      </div>
    </Insight>
  )
}

export function BoardExample() {
  const tr = useCopy()

  const [steps, setSteps] = useState<Stage[]>([...lanes])
  const visiting = steps.filter((s) => s === "Bejárás").length
  return (
    <Insight
      note={
        <>
          {visiting ? (
            <>
              <b>{visiting} lakás</b> van a Bejárás oszlopban.{" "}
            </>
          ) : (
            ""
          )}
          A megtekintést telefonon egyeztesd a hirdetővel. A státusz módosítása
          nem küld értesítést.
        </>
      }
    >
      <div className="story-homes tour-board">
        {saved.map((h, i) => (
          <div key={h.id}>
            <Image
              unoptimized
              width={64}
              height={48}
              src={photo(h.photos[0]!)}
              alt=""
            />
            <div>
              <b>{h.area}</b>
              <small>
                {price(h.price)} · {h.size} m²
              </small>
            </div>
            <select
              aria-label={h.area + tr(" állapota")}
              value={steps[i]}
              onChange={(event) => {
                const stage = event.target.value as Stage
                setSteps((old) => old.map((v, j) => (j === i ? stage : v)))
              }}
            >
              {lanes.map((lane) => (
                <option key={lane}>{lane}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </Insight>
  )
}

export function ListingExample() {
  const tr = useCopy()

  const [choice, choose] = useState(1)
  const home = saved[0]!
  return (
    <Insight
      note={
        <>
          A két külön szoba jól jöhet annak, aki otthonról dolgozik. A{" "}
          <b>{home.balcony} m²-es erkélyt</b> a fotókon is érdemes megmutatni.
        </>
      }
    >
      <Choices
        label={tr("Hirdetés nézete")}
        labels={["Fotó", "Alaprajz"]}
        selected={choice}
        choose={choose}
      />
      <div className="tour-plan">
        {choice ? (
          <FloorPlan home={home} />
        ) : (
          <Image
            unoptimized
            src={photo(home.photos[0]!)}
            width={520}
            height={390}
            alt="A lágymányosi mintalakás"
          />
        )}
      </div>
    </Insight>
  )
}
