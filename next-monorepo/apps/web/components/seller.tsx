import { LeaInput } from "./lea-input"
import { useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Plus,
  Pencil,
  Pause,
  Play,
  TrendingUp,
  Users,
  ChartNoAxesCombined,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { readLocal, storeLocal, useLocal } from "@/lib/local"
import { amount, price, money } from "@/lib/homes"
import {
  activity,
  activeCampaign,
  blank,
  demand,
  demoAds,
  offers,
  sample,
  sections,
  summary,
  title,
  total,
  type Ad,
  type Go,
  type Section,
} from "@/lib/seller"
import { LeaHeader } from "./lea"
import { LeaPanel } from "./lea-panel"
import { LeaPause } from "./tile-field"
import { useTyping } from "./typing"
import { Leads, useInquiries } from "./seller-leads"
import { SellerStats } from "./seller-stats"
import { SellerEditor, Thumb } from "./seller-editor"
import { Plans, Promote, type Office } from "./seller-offers"

function Reply({ text }: { text: string }) {
  const [length] = useTyping(text.length, 850)
  return <p>{text.slice(0, length)}</p>
}
type Turn = { q: string; a: string; at: number }
function SellerLea({
  ad,
  tab,
  turns,
  fresh,
  ask,
}: {
  ad: Ad
  tab: Section
  fresh: number
  turns: Turn[]
  ask: (turn: Turn) => void
}) {
  const [open, expand] = useState(false)
  const [message, setMessage] = useState("")
  const log = useRef<HTMLDivElement>(null)
  const { audience, current, target, buyers, preferences, comparable, diff } =
    demand(ad)
  const leads = total(activity(ad, 3).slice(-30))
  const editing = tab === "edit" || tab === "create"
  const intro = editing
    ? "Kezdd az alapadatokkal. A pontos hely, az ár és az alapterület alapján tudom a megfelelő vevőknek ajánlani a hirdetést."
    : tab === "plans"
      ? "Ha egy otthont adnál el, az ingyenes csomaggal is elindulhatsz. Ha csapatban dolgoztok, az ingatlanirodai csomagok között találtok közös hirdetéskezelést."
      : tab === "promote"
        ? "A kiemelés csak azokhoz jut el, akiknek megfelel az ingatlan. A keresési feltételeket és az értékelésemet nem változtatja meg."
        : ad.paused
          ? "Ez a hirdetés szünetel. A Hirdetéseim alatt újraindíthatod."
          : tab === "leads"
            ? "Telefonon egyeztettetek? Válaszd ki az időpontot, és elég megadnod az érdeklődő nevét. A naptáradat csak te kezeled. Az érdeklődők nem foglalhatnak közvetlenül."
            : "Az elmúlt 30 napban " +
              amount(audience) +
              " vevő keresett hasonló otthont a környéken. Közülük " +
              amount(current) +
              " keresőnek fér bele a " +
              price(+ad.cost) +
              "-os irányár."
  const gap = buyers(target) - current
  const priceHint =
    gap > 0
      ? "Ha " +
        price(target) +
        " lenne az irányár, további " +
        gap +
        " vevő keresésében jelenhetnél meg."
      : "Az irányár már belefér a legtöbb hasonló ingatlant kereső vevő keretébe."
  const match = preferences.find((p) => p.has) ?? preferences[0]!
  const featureHint =
    match.name +
    " szerepel a keresések " +
    match.percent +
    "%-ában. " +
    (match.has
      ? "Ezt érdemes egy fotóval is megmutatni."
      : "Ha van ilyen az ingatlanban, jelöld meg a jellemzőknél.")
  const followUp = !leads
    ? "Ha megérkezik az első kérdés, segítek megfogalmazni a választ."
    : fresh
      ? fresh +
        " új üzeneted van. Kezdd az időpontot kérőkkel. A válaszjavaslatomat elküldés előtt átírhatod."
      : "Minden új megkeresést feldolgoztál. A megbeszélt időpontot az üzenet mellett rögzítheted."
  const hint =
    tab === "leads"
      ? followUp
      : editing
        ? "Válassz világos, fekvő borítóképet. A második lépésben a megadott jellemzőkből leírást is készítek."
        : tab === "plans"
          ? "Az árpróbát és a részletes statisztikákat a Pro csomagban találod."
          : tab === "promote"
            ? "Egy rövid próbához 7 napot javaslok. A napi értesítőkhöz válaszd a prémium megjelenést."
            : priceHint
  function send(q: string) {
    const text = q.trim()
    if (!text) return
    const a = /ár|mennyi|drág|olcs|keret/i.test(text)
      ? priceHint +
        " A környék mediánja " +
        money(comparable) +
        "/m², az eltérés " +
        diff +
        "%."
      : /kiemel|hirdes|reklám/i.test(text)
        ? "A 7 napos kiemelés " +
          money(offers[0]!.fee) +
          ". A prémium csomag a megfelelő napi értesítőkben is megjelenhet."
        : /érdeklőd|írt|mentés/i.test(text)
          ? leads +
            " megkeresés és " +
            total(activity(ad, 1).slice(-30)) +
            " mentés érkezett az elmúlt 30 napban."
          : /fotó|leírás|jellemző|fontos|keresnek/i.test(text)
            ? featureHint
            : "Az ár, a kiemelés, a fotók és az érdeklődők kapcsán tudok segíteni a mintaadatok alapján."
    ask({ q: text, a, at: Date.now() })
    requestAnimationFrame(() =>
      log.current?.scrollTo({ top: log.current.scrollHeight })
    )
  }
  return (
    <LeaPanel seller>
      <div
        className="lea-card"
        data-open={open}
        onKeyDown={(e) => {
          if (e.key === "Escape") expand(false)
        }}
      >
        <LeaHeader expanded={open} onToggle={expand} label="Lea tanácsai" />
        <div className="lea-body">
          <div className="sales-chat" ref={log}>
            <small>
              {editing
                ? "Hirdetésfeladás"
                : tab === "plans"
                  ? "Eladói csomagok"
                  : title(ad)}
            </small>
            <Reply key={intro} text={intro} />
            <div className="sales-hint">
              <h3>
                <TrendingUp size={18} />
                {tab === "leads"
                  ? "Következő lépés"
                  : editing
                    ? "Fotók és leírás"
                    : tab === "plans" || tab === "promote"
                      ? "Amit javaslok"
                      : "Lehetőség az árban"}
              </h3>
              <p>{hint}</p>
              {tab === "overview" && (
                <button
                  className="inline"
                  onClick={() => {
                    document
                      .querySelector("#price-test")
                      ?.scrollIntoView({ block: "center" })
                    document
                      .querySelector<HTMLInputElement>("#price-test input")
                      ?.focus({ preventScroll: true })
                  }}
                >
                  Árpróba <ArrowRight />
                </button>
              )}
            </div>
            {!editing && tab === "overview" && <p>{featureHint}</p>}
            {turns.map(({ q, a, at }, i) => (
              <div className="seller-turn" key={i}>
                <p>{q}</p>
                <LeaPause at={at} question={q}>
                  <p>{a}</p>
                </LeaPause>
              </div>
            ))}
          </div>
          {!editing && (
            <>
              <div className="sales-questions">
                {[
                  "Mit keresnek a vevők?",
                  "Megéri a kiemelés?",
                  "Jó az irányár?",
                ].map((q) => (
                  <button key={q} className="chip" onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
              <div className="sales-compose">
                <LeaInput
                  value={message}
                  placeholder="Kérdezz Leától…"
                  onChange={setMessage}
                  send={(text) => {
                    send(text)
                    setMessage("")
                  }}
                />
                <div className="guide-tools">
                  <span className="sample-note">Mintaadatok</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </LeaPanel>
  )
}

type Workspace = { ads: Ad[]; draft?: Ad; office: Office }
const tabs = ["overview", "listings", "leads", "promote", "plans"] as const
const initial: Workspace = {
  ads: demoAds,
  office: { plan: 0, sync: "XML", members: [] },
}

export function adoptSellerDemo(address: string) {
  const key = "seller-v1:"
  const guest = readLocal<Workspace>(key + "guest", initial)
  if (readLocal(key + address, null)) return
  // Only move the guest workspace into an unused local demo account.
  if (storeLocal(key + address, guest)) {
    localStorage.removeItem("ingatlan1:" + key + "guest")
    const bookings = readLocal("appointments:guest", null)
    if (
      bookings &&
      !readLocal("appointments:" + address, null) &&
      storeLocal("appointments:" + address, bookings)
    )
      localStorage.removeItem("ingatlan1:appointments:guest")
    for (const ad of guest.ads) {
      const old = key + "guest:" + ad.id
      const leads = readLocal(old, null)
      if (leads && storeLocal(key + address + ":" + ad.id, leads))
        localStorage.removeItem("ingatlan1:" + old)
    }
  }
}
export function Seller({
  email,
  navigate,
}: {
  email: string
  navigate: (url: string) => void
}) {
  const params = useSearchParams()
  const storage = "seller-v1:" + (email || "guest")
  const [workspace, store] = useLocal<Workspace>(storage, initial)
  const { ads, draft, office } = workspace
  const ad = ads.find((a) => a.id === params.get("ad")) ?? ads[0]!
  const inquiries = useInquiries(storage, ad)
  const page = params.get("tab") as Section
  const tab = Object.hasOwn(sections, page) ? page : "overview"
  const [notice, notify] = useState("")

  const [conversations, chat] = useState<Record<string, Turn[]>>({})
  const [now] = useState(() => Date.now())
  const campaign = activeCampaign(ad, now)
  const editing = tab === "create" || tab === "edit"
  const go: Go = (tab, id = ad.id) => {
    notify("")
    navigate("?view=elado&tab=" + tab + "&ad=" + encodeURIComponent(id))
  }
  function update(
    data: Partial<Workspace>,
    message: string,
    section?: Section,
    id?: string
  ) {
    if (store({ ...workspace, ...data })) {
      if (section) go(section, id)
      notify(message)
    }
  }
  function replace(value: Ad, message: string, section?: Section) {
    update(
      { ads: ads.map((a) => (a.id === value.id ? value : a)) },
      message,
      section,
      value.id
    )
  }
  return (
    <main className="shell browse-page seller">
      <SellerLea
        key={ad.id}
        ad={ad}
        tab={tab}
        fresh={inquiries.rows.filter((r) => r.data.stage === "Új").length}
        turns={conversations[ad.id] ?? []}
        ask={(turn) =>
          chat({
            ...conversations,
            [ad.id]: [...(conversations[ad.id] ?? []), turn],
          })
        }
      />
      <div className="sales-main">
        <div className="sales-line sales-title">
          <h1>
            {editing
              ? tab === "edit"
                ? "Hirdetés szerkesztése"
                : "Új hirdetés"
              : "Eladói felület"}
          </h1>
          {!editing && (
            <Button className="action" onClick={() => go("create")}>
              <Plus />
              {draft ? "Piszkozat folytatása" : "Új hirdetés"}
            </Button>
          )}
        </div>
        {!editing && (
          <div className="sales-tabs">
            {tabs.map((t) => (
              <button
                key={t}
                aria-current={tab === t ? "page" : undefined}
                onClick={() => go(t)}
              >
                {sections[t]}
              </button>
            ))}
          </div>
        )}
        {notice && (
          <div role="status" className="sales-notice">
            <Check size={17} />
            {notice}
            <button onClick={() => notify("")}>Rendben</button>
          </div>
        )}
        <div className="sales-flow" key={tab + ad.id}>
          {!editing && tab !== "listings" && tab !== "plans" && (
            <div className="sales-line">
              <div className="sales-property sales-picker">
                <Thumb ad={ad} />
                <div>
                  <h2>
                    {title(ad)} <ChevronDown size={17} />
                  </h2>
                  <p>{summary(ad)}</p>
                  {(ad.paused || campaign) && (
                    <small>{ad.paused ? "Szünetel" : "Kiemelt"}</small>
                  )}
                </div>
                <select
                  aria-label="Hirdetés kiválasztása"
                  value={ad.id}
                  onChange={(e) => go(tab, e.target.value)}
                >
                  {ads.map((a) => (
                    <option value={a.id} key={a.id}>
                      {title(a)} · {price(+a.cost)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sales-buttons">
                <button
                  className="chip"
                  aria-label="Szerkesztés – hirdetés"
                  onClick={() => go("edit")}
                >
                  <Pencil /> Szerkesztés
                </button>
                {tab !== "promote" && (
                  <button
                    className="chip sales-boost"
                    onClick={() => go("promote")}
                  >
                    <ArrowUpRight />
                    {campaign ? "Kiemelés kezelése" : "Kiemelés"}
                  </button>
                )}
              </div>
            </div>
          )}
          {tab === "overview" && (
            <SellerStats
              key={ad.cost}
              ad={ad}
              now={now}
              go={go}
              save={(a) => replace(a, "Az új irányár " + price(+a.cost) + ".")}
            />
          )}
          {tab === "leads" && (
            <Leads {...inquiries} homeId={ad.id} property={title(ad)} />
          )}
          {tab === "listings" && (
            <>
              {draft && (
                <div className="sales-line sales-callout">
                  <span>Piszkozat · {title(draft)}</span>
                  <button className="chip" onClick={() => go("create")}>
                    Folytatás
                  </button>
                </div>
              )}
              {ads.map((a) => (
                <section className="sales-panel" key={a.id}>
                  <div className="sales-line">
                    <button
                      className="sales-property"
                      onClick={() => go("overview", a.id)}
                    >
                      <Thumb ad={a} />
                      <div>
                        <h2>{title(a)}</h2>
                        <p>{summary(a)}</p>
                      </div>
                    </button>
                    <span className="inline">
                      {a.paused
                        ? "Szünetel"
                        : activeCampaign(a, now)
                          ? "Kiemelt"
                          : "Aktív"}
                    </span>
                  </div>
                  <div className="sales-buttons">
                    <button
                      className="chip"
                      onClick={() => go("overview", a.id)}
                    >
                      <ChartNoAxesCombined /> Statisztika
                    </button>
                    <button className="chip" onClick={() => go("edit", a.id)}>
                      <Pencil />
                      Szerkesztés
                    </button>
                    <button className="chip" onClick={() => go("leads", a.id)}>
                      <Users />
                      Érdeklődők
                    </button>
                    <button
                      className="chip"
                      onClick={() =>
                        replace(
                          { ...a, paused: !a.paused },
                          a.paused
                            ? "A hirdetés újra aktív."
                            : "A hirdetés szünetel."
                        )
                      }
                    >
                      {a.paused ? <Play /> : <Pause />}
                      {a.paused ? "Újraindítás" : "Szüneteltetés"}
                    </button>
                    <button
                      className="chip sales-boost"
                      onClick={() => go("promote", a.id)}
                    >
                      <ArrowUpRight />
                      Kiemelés
                    </button>
                  </div>
                </section>
              ))}
            </>
          )}
          {editing && (
            <SellerEditor
              initial={tab === "edit" ? ad : (draft ?? blank)}
              cancel={() => go("listings")}
              saveDraft={(d) =>
                update({ draft: d }, "Piszkozat mentve.", "listings")
              }
              save={(d) => {
                if (d.id) {
                  replace(d, "A módosításokat mentettük.", "overview")
                  return
                }
                const item = {
                  ...d,
                  id: crypto.randomUUID(),
                  baseline: +d.cost,
                }
                update(
                  { ads: [item, ...ads], draft: undefined },
                  "A hirdetés aktív a demóban.",
                  "overview",
                  item.id
                )
              }}
            />
          )}
          {tab === "promote" && (
            <Promote
              ad={ad}
              now={now}
              remaining={office.balance ?? 0}
              save={(a) => {
                const cost = a.campaign?.credit && !ad.campaign ? 1 : 0
                update(
                  {
                    ads: ads.map((item) => (item.id === a.id ? a : item)),
                    office: {
                      ...office,
                      balance: (office.balance ?? 0) - cost,
                    },
                  },
                  a.paused !== ad.paused
                    ? "A hirdetés újra aktív."
                    : a.campaign
                      ? "Kiemelés aktiválva a demóban."
                      : "A kiemelést leállítottuk."
                )
                window.scrollTo(0, 0)
              }}
            />
          )}
          {tab === "plans" && (
            <Plans
              office={office}
              update={(office) =>
                update({ office }, "Módosítások mentve a demóban.")
              }
              imported={ads.some((a) => a.seed === 5)}
              importDemo={() =>
                update(
                  { ads: [sample(5), ...ads] },
                  "Mintahirdetés importálva.",
                  "listings",
                  sample(5).id
                )
              }
            />
          )}
        </div>
        <p className="sales-foot">
          Demó · Mintaadatok és becslések. A módosításokat csak ebben a
          böngészőben mentjük.
        </p>
      </div>
    </main>
  )
}
