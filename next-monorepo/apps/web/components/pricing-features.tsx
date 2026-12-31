"use client"

import { useState, type ReactNode } from "react"
import Image from "next/image"
import {
  ArrowUpRight,
  Bike,
  Bookmark,
  CalendarDays,
  Car,
  FileText,
  Send,
  TramFront,
} from "lucide-react"
import { useCopy } from "./language"
import { homes, homePhoto, money, price } from "@/lib/homes"
import { market } from "@/lib/district-market"
import regions from "@/lib/regions.json"
import { costs, rentalExamples } from "@/lib/rentals"
import { lanes } from "@/lib/board"
import { journey } from "@/lib/neighborhood"
import { homeValue } from "@/lib/home-value"
import { activity, total, demand, sample } from "@/lib/seller"

const home = homes[0]!
const districts = [market[10]!, market[12]!, market[13]!]
const ad = sample(0)
const forecast = demand(ad)
const flats = [45, 62, 80].map((size) => ({
  size,
  value: homeValue({ ...ad, district: "XI.", size: String(size) })!,
}))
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
  landlord: ["value", "demand", "send", "stats", "preferences", "appointments"],
  seeker: ["received", "board", "monthly", "district", "trip", "offer"],
  intro: ["demand", "send", "stats"],
} as const

export function FeatureGallery({
  group,
  tones,
}: {
  group: keyof typeof groups
  tones?: string[]
}) {
  const t = useCopy()
  const audience = Math.floor(forecast.subscribers(Number(ad.cost)) / 5) * 5
  const trial = [home.price - 5, home.price, home.price + 5]
  const offers = [99, 101, 103]
  const moments = [
    [t("Kedd", "Tuesday"), "17:30", t("Lakásbemutató", "Viewing")],
    [
      t("Csütörtök", "Thursday"),
      "18:00",
      t("Második bejárás", "Second viewing"),
    ],
    [t("Szombat", "Saturday"), "10:00", t("Videós bejárás", "Video tour")],
  ] as const
  const cards = {
    received: (
      <Preview
        key="received"
        title={t("Mit lát rólad a hirdető?", "What do advertisers see?")}
        href="/?account=1&signup=1"
        description={t(
          "Csak azt, hány emberhez illik az otthona. A nevedet és az elérhetőségedet nem. Te döntöd el, kinek írsz.",
          "Only how many people their home suits, never your name or contact details. You choose who to message."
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
        href="/?view=elado&tab=overview"
        description={t(
          "Csak azok kapják meg, akiknek az igényeihez és keretéhez illik, és kértek ajánlatot. Egyből írhatnak neked.",
          "It goes only to people whose needs and budget it fits and who asked for matches. They can message you straight away."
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
    stats: (
      <Preview
        key="stats"
        title={t(
          "Kit érdekel a hirdetésed?",
          "Who’s interested in your listing?"
        )}
        href="/?view=elado&tab=overview"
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
        href="/?view=elado&tab=overview"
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
    value: (
      <Preview
        key="value"
        title={t(
          "Mennyit érhet az otthonod?",
          "What could your home be worth?"
        )}
        href="/?view=elado"
        description={t(
          "Ingyenes becslés budapesti lakásokra, a kerületi irányárak és az alapterület alapján.",
          "A free estimate for Budapest flats, based on district asking prices and floor area."
        )}
        labels={flats.map((f) => f.size + " m²")}
        initial={1}
      >
        {(i) => {
          const { value } = flats[i]!
          return (
            <div className="preview-cost">
              <strong key={i}>{price(value.amount / 1e6)}</strong>
              <div aria-hidden="true">
                <i style={{ width: (100 * flats[i]!.size) / 80 + "%" }} />
              </div>
              <small>
                {districts[0]!.area} · {money(Math.round(value.meter))}/m²
              </small>
            </div>
          )
        }}
      </Preview>
    ),
    demand: (
      <Preview
        key="demand"
        title={t(
          "Hányan keresnek ilyen otthont?",
          "How many want a home like this?"
        )}
        href="/?view=elado&tab=overview"
        description={t(
          "Nézd meg három irányáron, hány vevő keretébe férne bele ez a 62 m²-es lágymányosi lakás.",
          "See how many buyers could afford this 62 m² Lágymányos flat at three asking prices."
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
      {groups[group].map((key, i) => (
        <div className="feature-slide" key={key} data-tone={tones?.[i]}>
          {cards[key]}
        </div>
      ))}
    </div>
  )
}
