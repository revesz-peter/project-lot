import { Inbox, PublishControls } from "./publication"
import { OwnLea, SellerReach, useReport } from "./reach"
import { useTransactionPrep } from "./transaction-prep"
import { useCopy } from "./language"
import { defaultLease } from "@/lib/rentals"
import { RentCosts } from "./lease"
import { asking } from "@/lib/seller"
import { LeaInput } from "./lea-input"
import { useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  ArrowRight,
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
import { useAccount, useStored } from "@/lib/account-store"
import { amount, price, money } from "@/lib/homes"
import {
  activity,
  featuredIds,
  blank,
  demand,
  demoAds,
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
import { Plans, type Office } from "./seller-offers"
import { HomeValue } from "./home-value"
import { SellerIntro } from "./seller-intro"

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
  const tr = useCopy()

  const prep = useTransactionPrep({
    id: ad.id,
    label: title(ad),
    asking: asking(ad),
    seller: true,
    rent: !!ad.lease,
  })
  const [open, expand] = useState(false)
  const [message, setMessage] = useState("")
  const log = useRef<HTMLDivElement>(null)
  if (tab === "create")
    return (
      <LeaPanel seller>
        <div className="lea-card" data-open={open}>
          <LeaHeader
            expanded={open}
            onToggle={expand}
            label={tr("Lea tanácsai")}
          />
          <div className="lea-body">
            <div className="sales-chat">
              <p>
                {tr(
                  "A közzétételhez saját fotó, leírás és pontos település szükséges. Budapesten add meg a kerületet is. A mentés után a Hirdetéseim alatt teheted nyilvánossá a hirdetést.",
                  "Add your own photo, a description and the town. For Budapest include a district. Save privately, then publish from My listings."
                )}
              </p>
            </div>
          </div>
        </div>
      </LeaPanel>
    )
  if (ad.lease)
    return (
      <LeaPanel seller>
        <div className="lea-card" data-open={open}>
          <LeaHeader
            expanded={open}
            onToggle={expand}
            label={tr("Lea tanácsai")}
          />
          <div className="lea-body">
            <div className="sales-chat">
              <p>
                {tr(
                  "A bérlőknek a teljes havi összeg és a beköltözéshez szükséges pénz is számít. Add meg a közös költséget, a rezsit és a kauciót külön."
                )}
              </p>
            </div>
          </div>
        </div>
      </LeaPanel>
    )
  const { audience, current, target, buyers, preferences, comparable, diff } =
    demand(ad)
  const leads = total(activity(ad, 3).slice(-30))
  const editing = tab === "edit"
  const intro = editing
    ? "Kezdd az alapadatokkal. A pontos hely, az ár és az alapterület alapján tudom az érdeklődőknek ajánlani a hirdetést."
    : tab === "plans"
      ? "Ha egy otthont adnál el, az ingyenes csomaggal is elindulhatsz. Ha csapatban dolgoztok, az ingatlanirodai csomagok között találtok közös hirdetéskezelést."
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
          ? "A Vevőradarral egy kiválasztott otthon előrébb kerül a találatok között, és megmutatjuk a hozzá illő keresőknek. Egyszeri díj, 30 napra. Hamarosan érkezik."
          : priceHint
  function send(q: string) {
    const text = q.trim()
    if (!text || prep.handle(text)) return
    const a = /ár|mennyi|drág|olcs|keret/i.test(text)
      ? priceHint +
        " A környék mediánja " +
        money(comparable) +
        "/m², az eltérés " +
        diff +
        "%."
      : /kiemel|hirdes|reklám|highlight|promot|featured/i.test(text)
        ? tr(
            "A kiemelés a Vevőradar része lesz, amely hamarosan érkezik. A kiválasztott otthon fizetett jelzéssel előrébb kerül a találatok között.",
            "Highlighting will be part of Buyer Radar, coming soon. The home you choose moves up in search results with a paid label."
          )
        : /érdeklőd|írt|mentés/i.test(text)
          ? leads +
            " megkeresés és " +
            total(activity(ad, 1).slice(-30)) +
            " mentés érkezett az elmúlt 30 napban."
          : /fotó|leírás|jellemző|fontos|keresnek/i.test(text)
            ? featureHint
            : "Az ár, a kiemelés, a fotók és az érdeklődők kapcsán tudok segíteni a mintaadatok alapján."
    ask({
      q: tr(text),
      a:
        text === "Mit keresnek a vevők?"
          ? tr(
              a,
              `${tr(match.name)} appears in ${match.percent}% of local searches. Show it in a photo if your home has this feature.`
            )
          : text === "Jó az irányár?"
            ? tr(
                a,
                `The local median is ${money(comparable)}/m². Your price is ${Math.abs(diff)}% ${diff < 0 ? "below" : "above"} it.`
              )
            : a,
      at: Date.now(),
    })
    requestAnimationFrame(() =>
      log.current?.scrollTo({ top: log.current.scrollHeight })
    )
  }
  return (
    <LeaPanel seller>
      {prep.dialog}
      <div
        className="lea-card"
        data-open={open}
        onKeyDown={(e) => {
          if (e.key === "Escape") expand(false)
        }}
      >
        <LeaHeader
          expanded={open}
          onToggle={expand}
          label={tr("Lea tanácsai")}
        />
        <div className="lea-body">
          <div className="sales-chat" ref={log}>
            <small>
              {editing
                ? tr("Hirdetésfeladás")
                : tab === "plans"
                  ? tr("Eladói csomagok")
                  : title(ad)}
            </small>
            <Reply
              key={intro}
              text={tr(
                intro,
                editing
                  ? "Start with the exact location, price and floor area so I can match the listing to buyers."
                  : tab === "plans"
                    ? "Choose a plan for your listing or manage your team’s portfolio."
                    : ad.paused
                      ? "Your listing is paused. Resume it in My listings."
                      : tab === "leads"
                        ? "Record agreed viewing times here. Only you can manage your calendar."
                        : `In the past 30 days, ${amount(audience)} buyers looked for a similar home nearby. The asking price of ${price(+ad.cost)} fits ${amount(current)} budgets.`
              )}
            />
            <div className="sales-hint">
              <h3>
                <TrendingUp size={18} />
                {tab === "leads"
                  ? tr("Következő lépés")
                  : editing
                    ? tr("Fotók és leírás")
                    : tab === "plans"
                      ? tr("Amit javaslok")
                      : tr("Lehetőség az árban")}
              </h3>
              <p>
                {tr(
                  hint,
                  tab === "leads"
                    ? "Check viewing requests and confirm agreed appointments."
                    : editing
                      ? "Choose a well-lit landscape cover photo."
                      : tab === "plans"
                        ? "Buyer Radar moves one chosen home up in search results and shows it to matching buyers. One payment covers 30 days. Coming soon."
                        : gap > 0
                          ? `At ${price(target)}, you could appear in ${gap} more buyers’ searches.`
                          : "Most matching buyers can afford this asking price."
                )}
              </p>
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
                  {tr("Árpróba")} <ArrowRight />
                </button>
              )}
            </div>
            {!editing && tab === "overview" && (
              <p>
                {tr(
                  featureHint,
                  `${tr(match.name)} appears in ${match.percent}% of searches. ${match.has ? "Show it in a photo." : "Include it if available."}`
                )}
              </p>
            )}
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
                <button
                  type="button"
                  className="chip"
                  onClick={() => prep.open("agreement")}
                >
                  {tr("Adásvétel", "Sale agreement")}
                </button>
                {[
                  "Mit keresnek a vevők?",
                  "Hogyan működik a kiemelés?",
                  "Jó az irányár?",
                ].map((q) => (
                  <button key={q} className="chip" onClick={() => send(q)}>
                    {tr(q)}
                  </button>
                ))}
              </div>
              <div className="sales-compose">
                <LeaInput
                  history={turns.map((t) => t.q)}
                  value={message}
                  placeholder={tr("Kérdezz Leától…")}
                  onChange={setMessage}
                  send={(text) => {
                    send(text)
                    setMessage("")
                  }}
                />
                <div className="guide-tools">
                  <span className="sample-note">{tr("Mintaadatok")}</span>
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
const tabs = ["overview", "listings", "leads", "plans"] as const
const initial: Workspace = {
  ads: demoAds,
  office: { plan: 0, sync: "XML", members: [] },
}

export function Seller({ navigate }: { navigate: (url: string) => void }) {
  const tr = useCopy()

  const params = useSearchParams()
  const { user } = useAccount()
  const storage = "seller-v1"
  const [workspace, store] = useStored<Workspace>(storage, initial)
  const { ads, draft, office } = workspace
  const ad = ads.find((a) => a.id === params.get("ad")) ?? ads[0]!
  const [request] = useStored("rent-request:" + ad.id, "")
  const inquiries = useInquiries(storage, ad)
  const reach = useReport(ad)
  const legacyPro =
    params.get("join") === "pro" || params.get("tab") === "promote"
  const page = (legacyPro ? "plans" : params.get("tab")) as Section
  const tab = Object.hasOwn(sections, page) ? page : "overview"
  const [notice, notify] = useState("")

  const [conversations, chat] = useState<Record<string, Turn[]>>({})
  const [now] = useState(() => Date.now())
  const featured = featuredIds(ads, office.plan, now)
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
  // Any other parameter asks for a specific part of the workspace.
  if (
    !user &&
    !draft &&
    ads.every((a) => a.seed !== undefined) &&
    [...params.keys()].every((key) => key === "view")
  )
    return (
      <SellerIntro
        start={(d) => (d ? update({ draft: d }, "", "create") : go("create"))}
        example={() => go("overview")}
      />
    )
  return (
    <main className="shell browse-page seller">
      {ad.seed === undefined && tab !== "create" ? (
        <OwnLea key={ad.id} ad={ad} reach={reach} />
      ) : (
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
      )}
      <div className="sales-main">
        <div className="sales-line sales-title">
          <h1>
            {editing
              ? tab === "edit"
                ? tr("Hirdetés szerkesztése")
                : tr("Új hirdetés")
              : tr("Eladói felület")}
          </h1>
          {!editing && (
            <Button className="action" onClick={() => go("create")}>
              <Plus />
              {draft ? tr("Piszkozat folytatása") : tr("Új hirdetés")}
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
                {tr(sections[t])}
              </button>
            ))}
          </div>
        )}
        {notice && (
          <div role="status" className="sales-notice">
            <Check size={17} />
            {notice}
            <button onClick={() => notify("")}>{tr("Rendben")}</button>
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
                  <p>{summary(ad, tr)}</p>
                  {ad.seed !== undefined && (
                    <small>
                      {tr(
                        "Mintahirdetés · példaadatok",
                        "Sample listing · illustrative data"
                      )}
                    </small>
                  )}
                  {(ad.paused || featured.has(ad.id)) && (
                    <small>{ad.paused ? tr("Szünetel") : tr("Kiemelt")}</small>
                  )}
                </div>
                <select
                  aria-label={tr("Hirdetés kiválasztása")}
                  value={ad.id}
                  onChange={(e) => go(tab, e.target.value)}
                >
                  {ads.map((a) => (
                    <option value={a.id} key={a.id}>
                      {title(a)} · {asking(a)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sales-buttons">
                <button
                  className="chip"
                  aria-label={tr("Szerkesztés – hirdetés")}
                  onClick={() => go("edit")}
                >
                  <Pencil /> {tr("Szerkesztés")}
                </button>
              </div>
            </div>
          )}
          {tab === "overview" && ad.seed === undefined && (
            <SellerReach key={reach.id} ad={ad} reach={reach} />
          )}
          {tab === "overview" && ad.seed === undefined && <HomeValue ad={ad} />}
          {tab === "overview" && ad.seed === undefined && (
            <section className="sales-panel">
              <PublishControls ad={ad} />
              {ad.lease && <RentCosts ad={ad} lease={ad.lease} />}
            </section>
          )}
          {tab === "overview" && ad.seed !== undefined && ad.lease && (
            <section className="sales-panel">
              <h2>{tr("Bérleti feltételek")}</h2>
              <RentCosts ad={ad} lease={ad.lease} />
              {request && (
                <p style={{ overflowWrap: "anywhere" }}>
                  <strong>{tr("Helyi érdeklődés")}</strong> · {request}
                </p>
              )}
              {!ad.paused && (
                <button
                  className="chip"
                  onClick={() =>
                    navigate("?view=kiado&listing=" + encodeURIComponent(ad.id))
                  }
                >
                  {tr("Kiadó hirdetés megnyitása")}
                </button>
              )}
            </section>
          )}
          {tab === "overview" && ad.seed !== undefined && !ad.lease && (
            <SellerStats
              key={ad.id + ad.cost}
              ad={ad}
              now={now}
              go={go}
              save={(a) => replace(a, "Az új irányár " + price(+a.cost) + ".")}
            />
          )}
          {tab === "leads" && ad.seed === undefined && (
            <Inbox key={ad.id} draft={ad.id} />
          )}
          {tab === "leads" && ad.seed !== undefined && (
            <Leads {...inquiries} homeId={ad.id} property={title(ad)} />
          )}
          {tab === "listings" && (
            <>
              {draft && (
                <div className="sales-line sales-callout">
                  <span>
                    {tr("Piszkozat ·")} {title(draft)}
                  </span>
                  <button className="chip" onClick={() => go("create")}>
                    {tr("Folytatás")}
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
                        <p>{summary(a, tr)}</p>
                      </div>
                    </button>
                    <span className="inline">
                      {a.seed === undefined
                        ? tr("Saját hirdetés", "Your listing")
                        : a.paused
                          ? tr("Szünetel")
                          : a.soon
                            ? tr("Hamarosan")
                            : featured.has(a.id)
                              ? tr("Kiemelt")
                              : tr("Aktív")}
                    </span>
                  </div>
                  <div className="sales-buttons">
                    <button
                      className="chip"
                      onClick={() => go("overview", a.id)}
                    >
                      <ChartNoAxesCombined />{" "}
                      {a.lease || a.seed === undefined
                        ? tr("Áttekintés")
                        : tr("Statisztika")}
                    </button>
                    <button className="chip" onClick={() => go("edit", a.id)}>
                      <Pencil />
                      {tr("Szerkesztés")}
                    </button>
                    {a.seed !== undefined && (
                      <button
                        className="chip"
                        onClick={() =>
                          replace(
                            { ...a, soon: !a.soon },
                            a.soon
                              ? "A hirdetés aktív."
                              : "Előhirdetésre váltottál."
                          )
                        }
                      >
                        {a.soon
                          ? a.lease
                            ? tr("Kiadás indítása")
                            : tr("Értékesítés indítása")
                          : tr("Hamarosan")}
                      </button>
                    )}
                    <button className="chip" onClick={() => go("leads", a.id)}>
                      <Users />
                      {tr("Érdeklődők")}
                    </button>
                    {(a.seed !== undefined || a.paused) && (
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
                        {a.paused ? tr("Újraindítás") : tr("Szüneteltetés")}
                      </button>
                    )}
                  </div>
                  {a.seed === undefined ? (
                    <PublishControls ad={a} />
                  ) : (
                    <small>{tr("Mintahirdetés", "Sample listing")}</small>
                  )}
                </section>
              ))}
            </>
          )}
          {editing && (
            <SellerEditor
              initial={
                tab === "edit"
                  ? ad
                  : (draft ??
                    (params.has("rent")
                      ? { ...blank, lease: defaultLease }
                      : blank))
              }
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
                  tr("Privát hirdetés mentve.", "Listing saved privately."),
                  "listings",
                  item.id
                )
              }}
            />
          )}
          {tab === "plans" && (
            <Plans
              initialPlan={
                legacyPro || params.get("plan") === "pro" ? 1 : office.plan
              }
              office={office}
              ads={ads.filter((a) => !a.lease)}
              update={(office) =>
                update(
                  { office },
                  tr(
                    "Módosítások mentve a demóban.",
                    "Changes saved in the demo."
                  )
                )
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
          {tr(
            "A mintahirdetések statisztikái és érdeklődői fiktívek.",
            "Statistics and enquiries on sample listings are fictitious."
          )}
        </p>
      </div>
    </main>
  )
}
