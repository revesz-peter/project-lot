"use client"

import { useState, type ReactNode } from "react"
import Image from "next/image"
import {
  ArrowUpRight,
  CalendarDays,
  FileText,
  KeyRound,
  Wallet,
  ListChecks,
  Bookmark,
  Sparkles,
  Send,
  Bike,
  Car,
  TramFront,
} from "lucide-react"
import { useCopy } from "./language"
import { homes, homePhoto, money, price } from "@/lib/homes"
import { matches, parse } from "@/lib/search"
import { market } from "@/lib/district-market"
import regions from "@/lib/regions.json"
import { layout } from "@/lib/layouts"
import { costs, rentalExamples } from "@/lib/rentals"
import { lanes } from "@/lib/board"
import { journey, environment } from "@/lib/neighborhood"
import { activity, total, demand, sample } from "@/lib/seller"

const home = homes[0]!
const plan = layout(home)
const districts = [market[10]!, market[12]!, market[13]!]
const ad = sample(0)
const forecast = demand(ad)
const historySamples = [0, 1, 3].map((metric) =>
  activity(ad, metric).slice(-30)
)

// Local preview controls never mutate the visitor's board or seller workspace.
function Preview({
  title,
  description,
  labels,
  children,
  initial = 0,
  href,
}: {
  title: string
  description: string
  labels: readonly string[]
  children: (choice: number) => ReactNode
  initial?: number
  href: string
}) {
  const [choice, choose] = useState(initial)
  return (
    <article className="price-preview">
      <header>
        <h3>
          <a href={href}>
            {title}
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </h3>
        <p>{description}</p>
      </header>
      <div className="preview-stage">
        <div className="preview-picture" aria-live="polite" aria-atomic="true">
          {children(choice)}
        </div>
        <div className="preview-choices" role="group" aria-label={title}>
          {labels.map((label, i) => (
            <button
              type="button"
              key={label}
              aria-pressed={i === choice}
              onClick={() => choose(i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </article>
  )
}

function SentHome() {
  const t = useCopy()
  return (
    <div className="preview-paper">
      <Image
        unoptimized
        src={homePhoto(home, 0)}
        width={76}
        height={57}
        alt={home.area}
      />
      <div>
        <b>{t("Illik a keresésedhez", "Matches your search")}</b>
        <small>
          {home.area} · {home.size} m² · {price(home.price)}
        </small>
      </div>
    </div>
  )
}

export const groups = {
  landlord: [
    "demand",
    "send",
    "stats",
    "appointments",
    "copy",
    "preferences",
    "agreement",
    "rooms",
  ],
  seeker: [
    "search",
    "received",
    "monthly",
    "board",
    "district",
    "rooms",
    "offer",
    "trip",
    "noise",
  ],
} as const

export function FeatureGallery({ group }: { group: keyof typeof groups }) {
  const t = useCopy()
  const phrases = [
    t(
      "Két szobás lakás Budán, 110 millióig",
      "Flat in Buda with 2 rooms up to 110 million"
    ),
    t(
      "Erkélyes lakás lifttel, 90 millió alatt",
      "Flat with a balcony and lift under 90 million"
    ),
    t("Kertes ház garázzsal", "House with a garden and garage"),
  ]
  const audience = Math.floor(forecast.subscribers(Number(ad.cost)) / 5) * 5
  const trial = [home.price - 5, home.price, home.price + 5]
  const offers = [99, 101, 103]
  const rooms = [t("Nappali", "Living room"), t("Háló", "Bedroom")]
  const moments = [
    [t("Kedd", "Tuesday"), "17:30", t("Lakásbemutató", "Viewing")],
    [
      t("Csütörtök", "Thursday"),
      "18:00",
      t("Második bejárás", "Second viewing"),
    ],
    [t("Szombat", "Saturday"), "10:00", t("Videós bejárás", "Video tour")],
  ] as const
  const topics = [
    [
      Wallet,
      t("Fizetési ütemezés", "Payment schedule"),
      t(
        "Mikor érkeznének a vételárrészletek?",
        "When would each instalment arrive?"
      ),
    ],
    [
      ListChecks,
      t("Berendezés", "Fixtures"),
      t("Melyik bútor marad a lakásban?", "Which furniture stays in the flat?"),
    ],
    [
      KeyRound,
      t("Birtokbaadás", "Handover"),
      t("Mikor adnád át a kulcsokat?", "When could you hand over the keys?"),
    ],
  ] as const
  const openings = [
    t(
      "62 m²-es lakás eladó Lágymányoson, külön hálószobával.",
      "For sale in Lágymányos, a 62 m² flat with a separate bedroom."
    ),
    t(
      "Külön hálószoba és világos nappali vár ebben a 62 m²-es lágymányosi lakásban.",
      "A separate bedroom and a bright living room make up this 62 m² Lágymányos flat."
    ),
    t(
      "Lágymányoson, a XI. kerületben kínálunk egy 62 m²-es, kétszobás lakást.",
      "In Lágymányos, District XI, this two-room flat offers 62 m² of living space."
    ),
  ]
  const cards = {
    appointments: (
      <Preview
        key="appointments"
        title={t(
          "Mikor jön a következő érdeklődő?",
          "When is your next viewing?"
        )}
        href="/?view=elado&tab=leads"
        description={t(
          "Rögzítsd a megbeszélt időpontokat az üzenetek mellett. A bejárást a saját naptáradba is átviheted.",
          "Keep appointments beside each enquiry and add viewings to your calendar."
        )}
        labels={moments.map(([day]) => day)}
      >
        {(i) => (
          <div key={i} className="preview-meeting">
            <div className="preview-calendar">
              <CalendarDays size={23} />
              {moments[i]![0]}
            </div>
            <div>
              <strong>{moments[i]![1]}</strong>
              <small>{moments[i]![2]}</small>
            </div>
          </div>
        )}
      </Preview>
    ),
    copy: (
      <Preview
        key="copy"
        title={t("Hogyan kezdődjön a hirdetésed?", "What’s your opening line?")}
        href="/?view=elado&tab=create"
        description={t(
          "Lea a megadott adatokból fogalmaz. Nézd meg, hogyan változik az első mondat, ha más részletet emelsz ki.",
          "Lea uses the details you enter. Try three ways to introduce the same flat."
        )}
        labels={[
          t("Röviden", "Brief"),
          t("Elrendezés", "Layout"),
          t("Környék", "Area"),
        ]}
      >
        {(i) => (
          <div key={i} className="preview-paper">
            <Sparkles size={18} />
            <span>{openings[i]}</span>
          </div>
        )}
      </Preview>
    ),
    agreement: (
      <Preview
        key="agreement"
        title={t(
          "Mit egyeztess az adásvétel előtt?",
          "What should you agree before the sale?"
        )}
        href="/?view=elado&prep=agreement"
        description={t(
          "Lea segít összegyűjteni a nyitott kérdéseket az adásvételi szerződés ügyvédi egyeztetéséhez.",
          "Lea helps you prepare questions for your lawyer about the sale agreement."
        )}
        labels={[
          t("Fizetés", "Payment"),
          t("Bútorok", "Furniture"),
          t("Kulcsok", "Keys"),
        ]}
      >
        {(i) => {
          const [Icon, heading, question] = topics[i]!
          return (
            <div key={i} className="preview-paper">
              <Icon size={20} />
              <div>
                <b>{heading}</b>
                <small>{question}</small>
              </div>
            </div>
          )
        }}
      </Preview>
    ),
    offer: (
      <Preview
        key="offer"
        title={t(
          "Írásos vételi ajánlatot tennél?",
          "Preparing a written offer?"
        )}
        href={"/?home=" + home.id + "&prep=offer"}
        description={t(
          "Próbálj ki egy összeget. Lea egy vázlatba rendezi az árat, a fizetési tervet és az átadás időpontját az ügyvédi egyeztetéshez.",
          "Try an amount. Lea puts your price, payment plan and handover date into a draft for lawyer review."
        )}
        labels={offers.map(price)}
        initial={1}
      >
        {(i) => (
          <div className="preview-paper preview-offer">
            <FileText size={22} />
            <div>
              <small>
                {t("Ajánlati vázlat", "Offer notes")} · {home.area}
              </small>
              <strong key={i}>{price(offers[i]!)}</strong>
              <small>
                {t("Irányár", "Asking price")} · {price(home.price)}
              </small>
            </div>
          </div>
        )}
      </Preview>
    ),
    search: (
      <Preview
        key="search"
        title={t(
          "Mondd el a saját szavaiddal",
          "Just say it in your own words"
        )}
        href="/?view=kereses&all=1"
        description={t(
          "Nem kell szűrőket állítgatnod. Lea a mondatodból keres, és utána is hozzátehetsz vagy elvehetsz egy feltételt.",
          "No filters to set. Lea searches from your sentence, and you can add or drop a condition afterwards."
        )}
        labels={[
          t("Buda", "Buda"),
          t("Erkély", "Balcony"),
          t("Kert", "Garden"),
        ]}
      >
        {(i) => {
          const phrase = phrases[i]!
          const results = homes.filter((h) => matches(h, parse(phrase)))
          return (
            <div className="preview-matches">
              <q>{phrase}</q>
              <div key={i}>
                {results.slice(0, 3).map((h) => (
                  <Image
                    key={h.id}
                    src={homePhoto(h, 0)}
                    width={88}
                    height={72}
                    alt={h.area}
                    unoptimized
                  />
                ))}
              </div>
              <strong>
                <Sparkles size={16} />
                {results.length} {t("találat", "matches")}
              </strong>
            </div>
          )
        }}
      </Preview>
    ),
    received: (
      <Preview
        key="received"
        title={t("Az otthonok is megtalálnak", "Let homes come to you")}
        href="/?account=1&signup=1"
        description={t(
          "Ha kéred, a hirdetők elküldik, ami illik hozzád. Ők csak a létszámot látják, te döntöd el, kinek írsz.",
          "Ask for matching homes and advertisers can send them. They see only a total. You choose who to message."
        )}
        labels={[
          t("Te ezt látod", "You see"),
          t("A hirdető ezt látja", "They see"),
        ]}
      >
        {(i) =>
          i === 0 ? (
            <SentHome key={i} />
          ) : (
            <div key={i} className="preview-reach">
              <strong>
                {audience}+ {t("kereső", "people")}
              </strong>
              <small>
                {t("Név és elérhetőség nélkül", "No names or contact details")}
              </small>
            </div>
          )
        }
      </Preview>
    ),
    send: (
      <Preview
        key="send"
        title={t("Küldd el nekik egy gombbal", "Send it to them in one tap")}
        href="/?view=elado"
        description={t(
          "A hirdetésed azokhoz jut el, akik ilyet keresnek és kértek ajánlatot. Az oldalon kapják meg, és egyből írhatnak neked.",
          "Your listing reaches people who want a home like it and asked for matches. They get it on the site and can message you straight away."
        )}
        labels={[
          t("Te ezt látod", "You see"),
          t("A kereső ezt kapja", "They get"),
        ]}
      >
        {(i) =>
          i === 0 ? (
            <div key={i} className="preview-paper">
              <Send size={20} />
              <div>
                <b>
                  {t("Elküldve", "Sent")} · {audience}+ {t("kereső", "people")}
                </b>
                <small>
                  {t(
                    "Akik kértek hozzájuk illő otthont",
                    "Everyone who asked for matching homes"
                  )}
                </small>
              </div>
            </div>
          ) : (
            <SentHome key={i} />
          )
        }
      </Preview>
    ),
    district: (
      <Preview
        key="district"
        title={t("Mire elég 85 M Ft?", "What does 85M Ft buy?")}
        href="/?view=terkep"
        description={t(
          "Hány négyzetmétert kapsz 85 millió forintért a különböző kerületekben?",
          "See how much space 85 million Ft buys in three Budapest districts."
        )}
        labels={districts.map((d) => d.name.split(" ")[0]!)}
      >
        {(i) => (
          <div className="preview-district">
            <svg aria-hidden="true" viewBox={regions.budapest.viewBox}>
              {regions.budapest.areas.map((a) => (
                <path
                  key={a.name}
                  d={a.path}
                  stroke="#fff"
                  strokeWidth="2"
                  fill={
                    a.name === districts[i]!.name ? "currentColor" : "#c8bbf4"
                  }
                />
              ))}
            </svg>
            <div key={i}>
              <strong>{Math.floor(85000 / districts[i]!.price)} m²</strong>
              <small>{districts[i]!.area}</small>
            </div>
          </div>
        )}
      </Preview>
    ),
    rooms: (
      <Preview
        key="rooms"
        title={t("Melyik szoba van a képen?", "Which room is in the photo?")}
        href={"/?home=" + home.id}
        description={t(
          "Válassz szobát, és nézd meg a helyét az alaprajzon a fotója mellett.",
          "Pick a room to see its location on the plan and the matching photo."
        )}
        labels={rooms}
      >
        {(i) => (
          <div className="preview-rooms">
            <svg
              viewBox={`-.15 -1.6 ${plan.width + 0.3} ${plan.depth + 1.8}`}
              aria-hidden="true"
            >
              {plan.rooms.map((r, j) => (
                <rect
                  key={r.name}
                  x={r.x}
                  y={r.y}
                  width={r.w}
                  height={r.h}
                  stroke="#493a6a"
                  strokeWidth=".11"
                  fill={j === i ? "#b39aed" : "#fff"}
                />
              ))}
            </svg>
            <Image
              unoptimized
              key={i}
              width={132}
              height={110}
              src={homePhoto(home, plan.rooms[i]!.photo!)}
              alt={rooms[i]!}
            />
          </div>
        )}
      </Preview>
    ),
    monthly: (
      <Preview
        key="monthly"
        title={t(
          "Melyik lakásban olcsóbb élni?",
          "Which home costs less each month?"
        )}
        href="/?view=kiado"
        description={t(
          "Hasonlítsd össze két lakás bérleti díját rezsivel és közös költséggel együtt.",
          "Compare rents including utilities and building charges."
        )}
        labels={rentalExamples.slice(0, 2).map((ad) => ad.area)}
      >
        {(i) => {
          const listing = rentalExamples[i]!
          const { monthly, rent } = costs(listing, listing.lease)
          return (
            <div className="preview-cost">
              <strong key={i}>
                {money(monthly)} <small>{t("/ hó", "/ month")}</small>
              </strong>
              <div aria-hidden="true">
                <i style={{ width: (100 * rent) / monthly + "%" }} />
                <i />
              </div>
              <span>
                {t("Lakbér", "Rent")} <b>{money(rent)}</b>
              </span>
              <span>
                {t("Egyéb kiadások", "Other costs")}{" "}
                <b>{money(monthly - rent)}</b>
              </span>
            </div>
          )
        }}
      </Preview>
    ),
    board: (
      <Preview
        key="board"
        title={t("Hol tart a lakáskeresés?", "Which homes are you viewing?")}
        href="/?view=kedvencek&kanban=1"
        description={t(
          "Kövessétek együtt a kiszemelt lakásokat a mentéstől a bejárásig.",
          "Track homes together from your first shortlist to viewings."
        )}
        labels={lanes.map((l) => t(l))}
      >
        {(i) => (
          <div className="preview-lanes">
            {lanes.map((l) => (
              <div key={l} />
            ))}
            <div
              className="preview-move"
              style={{ transform: `translateX(${i * 100}%)` }}
            >
              <div>
                <Image
                  unoptimized
                  src={homePhoto(home, 0)}
                  width={80}
                  height={55}
                  alt={home.area}
                />
                <strong>{price(home.price)}</strong>
                <Bookmark size={13} fill="currentColor" />
              </div>
            </div>
          </div>
        )}
      </Preview>
    ),
    trip: (
      <Preview
        key="trip"
        title={t("Mennyi idő beérni?", "How long is the commute?")}
        href="/?view=terkep&layer=travel"
        description={t(
          "Mivel érsz be reggel a leggyorsabban Újbudáról a Váci útra?",
          "Find the quickest morning route from Újbuda to Váci út."
        )}
        labels={[t("BKK", "Transit"), t("Autó", "Car"), t("Kerékpár", "Bike")]}
      >
        {(i) => {
          const Icon = [TramFront, Car, Bike][i]!
          return (
            <div className="preview-trip">
              <strong>
                {journey(districts[0]!.name, 2, i)} {t("perc", "min")}
              </strong>
              <div key={i}>
                <Icon size={20} />
              </div>
              <span>Újbuda</span>
              <span>Váci út</span>
            </div>
          )
        }}
      </Preview>
    ),
    noise: (
      <Preview
        key="noise"
        title={t("Melyik környék csendesebb?", "Which area is quieter?")}
        href="/?view=terkep&layer=noise"
        description={t(
          "Hasonlítsd össze három kerület becsült zajszintjét. Utcánként eltérhet a forgalom.",
          "Compare estimated noise levels across three districts."
        )}
        labels={districts.map((d) => d.name.split(" ")[0]!)}
      >
        {(i) => {
          const { noise } = environment(districts[i]!.name)
          return (
            <div className="preview-noise">
              <strong>{noise} dB</strong>
              <div aria-hidden="true">
                {Array.from({ length: 28 }, (_, n) => (
                  <i
                    key={n}
                    style={{
                      height:
                        Math.round(
                          (noise - 40) *
                            (1.55 +
                              Math.sin(n * 2 + i) * 0.78 +
                              Math.cos(n * 0.54) * 0.59)
                        ) + "px",
                      transitionDelay: n * 8 + "ms",
                    }}
                  />
                ))}
              </div>
              <small>{districts[i]!.area}</small>
            </div>
          )
        }}
      </Preview>
    ),
    stats: (
      <Preview
        key="stats"
        title={t(
          "Kit érdekel a hirdetésed?",
          "Who’s interested in your listing?"
        )}
        href="/?view=elado"
        description={t(
          "Nézd meg, hányan látták a hirdetést, mentették el vagy írtak az elmúlt 30 napban.",
          "See views, saves and enquiries over the last 30 days."
        )}
        labels={[
          t("Nézettség", "Views"),
          t("Mentések", "Saves"),
          t("Érdeklődők", "Enquiries"),
        ]}
      >
        {(i) => {
          const series = historySamples[i]!
          const max = Math.max(...series)
          return (
            <div className="preview-stats">
              <strong>{total(series)}</strong>
              <small>{t("30 nap", "30 days")}</small>
              <div aria-hidden="true">
                {series.map((value, n) => (
                  <i
                    key={n}
                    style={{
                      height: Math.max(3, (100 * value) / max) + "%",
                      transitionDelay: n * 7 + "ms",
                    }}
                  />
                ))}
              </div>
            </div>
          )
        }}
      </Preview>
    ),
    preferences: (
      <Preview
        key="preferences"
        title={t(
          "Mit mutass az első fotókon?",
          "What should you photograph first?"
        )}
        href="/?view=elado"
        description={t(
          "Nézd meg, melyik tulajdonságot keresik a legtöbben a környéken. Ha nálad is van ilyen, mutasd meg a hirdetésben.",
          "Check which features nearby buyers want most. If your home has one, show it in your listing."
        )}
        labels={forecast.preferences.slice(0, 3).map((item) => t(item.name))}
      >
        {(i) => {
          const preference = forecast.preferences[i]!
          return (
            <div className="preview-cost">
              <strong>{preference.percent}%</strong>
              <div aria-hidden="true">
                <i style={{ width: preference.percent + "%" }} />
                <i />
              </div>
              <small>
                {t(
                  "A keresők aránya, akiknek ez fontos",
                  "Share of buyers looking for this feature"
                )}
              </small>
            </div>
          )
        }}
      </Preview>
    ),
    demand: (
      <Preview
        key="demand"
        title={t("Hány vevőt érhetsz el?", "How many buyers could you reach?")}
        href="/?view=elado"
        description={t(
          "Próbálj ki másik irányárat egy 62 m²-es lágymányosi lakásra. A pontok mutatják, hány vevő keretébe férhet bele.",
          "Try a different asking price for a 62 m² flat in Lágymányos. The dots show how many buyers could afford it."
        )}
        labels={trial.map(price)}
        initial={1}
      >
        {(i) => {
          const buyers = forecast.buyers(trial[i]!)
          return (
            <div className="preview-reach">
              <strong key={i}>
                {buyers} {t("vevő", "buyers")}
              </strong>
              <small>
                {i === 1
                  ? t("A jelenlegi irányáron", "At the current asking price")
                  : (buyers > forecast.current ? "+" : "") +
                    (buyers - forecast.current) +
                    t(
                      " a jelenlegi árhoz képest",
                      " compared with the current price"
                    )}
              </small>
              <div aria-hidden="true">
                {Array.from({ length: 60 }, (_, n) => (
                  <i
                    key={n}
                    style={{ transitionDelay: n * 5 + "ms" }}
                    data-active={
                      n < Math.round((buyers / forecast.audience) * 60)
                    }
                  />
                ))}
              </div>
            </div>
          )
        }}
      </Preview>
    ),
  }
  return (
    <div
      className="price-gallery"
      role="region"
      aria-label={t("Interaktív példák", "Interactive examples")}
    >
      {groups[group].map((key) => (
        <div className="feature-slide" key={key}>
          {cards[key]}
        </div>
      ))}
    </div>
  )
}
