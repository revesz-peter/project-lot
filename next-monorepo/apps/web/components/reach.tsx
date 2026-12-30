import { useCallback, useEffect, useRef, useState } from "react"
import {
  Check,
  Eye,
  Bookmark,
  Mail,
  MessagesSquare,
  CalendarCheck,
  Send,
  Share2,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Modal } from "@workspace/ui/components/dialog"
import { useAccount, useStored } from "@/lib/account-store"
import { useCatalogue } from "@/lib/public-catalogue"
import { listingId, listingUrl } from "@/lib/publication"
import { viewSeries, type Report } from "@/lib/reach"
import { asking, title, type Ad } from "@/lib/seller"
import {
  groupSize,
  sellerAdvice,
  sellerAmount,
  sellerAnswer,
  sellerIntro,
} from "@/lib/seller-answer"
import { useCopy } from "./language"
import { LeaHeader } from "./lea"
import { LeaInput } from "./lea-input"
import { LeaPanel } from "./lea-panel"
import { VerifyEmail } from "./verify-email"

type State = { key: string; report: Report | null; failed: boolean }
export function useReport(ad: Ad) {
  const { user } = useAccount()
  const record = useCatalogue()?.mine.find((r) => r.draft === ad.id && r.active)
  const key = user && record ? record.id : ""
  const [state, set] = useState<State>()
  const owner = user?.id
  const load = useCallback(async () => {
    if (!key || !owner) return
    try {
      const response = await fetch(
        "/api/listings?report=" + encodeURIComponent(key),
        { headers: { "x-account": owner } }
      )
      if (!response.ok) throw Error()
      set({ key, report: await response.json(), failed: false })
    } catch {
      set({ key, report: null, failed: true })
    }
  }, [key, owner])
  useEffect(() => {
    const timer = setTimeout(() => void load())
    return () => clearTimeout(timer)
  }, [load])
  const current = state?.key === key ? state : undefined
  return {
    id: key,
    report: current?.report ?? null,
    failed: !!current?.failed,
    reload: load,
    replace: (report: Report) => set({ key, report, failed: false }),
  }
}
type Reach = ReturnType<typeof useReport>

export function SellerReach({ ad, reach }: { ad: Ad; reach: Reach }) {
  const tr = useCopy()
  const en = tr("hu", "en") === "en"
  const { user } = useAccount()
  const { id, report, failed } = reach
  const [review, open] = useState(false)
  const [busy, wait] = useState(false)
  const [result, tell] = useState("")
  const [error, warn] = useState("")
  if (!id) return null
  if (failed)
    return (
      <section className="sales-panel">
        <p role="alert">
          {tr(
            "A keresők és a megtekintések most nem tölthetők be.",
            "Matching people and views could not be loaded."
          )}
        </p>
        <button className="chip" onClick={() => void reach.reload()}>
          {tr("Újra", "Retry")}
        </button>
      </section>
    )
  if (!report)
    return (
      <section className="sales-panel" aria-busy="true">
        <p role="status">
          {tr("Keresők betöltése…", "Loading matching people…")}
        </p>
      </section>
    )
  const rent = !!ad.lease
  const most = Math.max(5, ...report.prices.map((p) => p.buyers ?? 0))
  const { series, total, previous } = viewSeries(report)
  const peak = Math.max(1, ...series.map((s) => s.count))
  const day = (value: string) =>
    new Date(value + "T12:00:00Z").toLocaleDateString(en ? "en-GB" : "hu-HU", {
      month: "short",
      day: "numeric",
    })
  const figures = [
    [Eye, tr("Látogató", "Visitors"), total],
    [Bookmark, tr("Mentés", "Saves"), report.saves],
    [MessagesSquare, tr("Megkeresés", "Enquiries"), report.enquiries],
    [
      CalendarCheck,
      tr("Megbeszélt bejárás", "Confirmed viewings"),
      report.visits,
    ],
  ] as const
  async function send() {
    if (busy || !user) return
    wait(true)
    warn("")
    try {
      const response = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-account": user.id },
        body: JSON.stringify({ action: "offer", id }),
      })
      const data = await response.json()
      if (!response.ok) throw Error()
      reach.replace(data.report)
      tell(
        tr(
          "Elküldtük mindenkinek, aki illik a hirdetéshez és kért ajánlatot. A Figyelők között látják.",
          "Sent to everyone who matches and asked for homes. They see it under Alerts."
        ) +
          " " +
          (data.email === "on"
            ? tr(
                "A megerősített címekre e-mailt is küldtünk.",
                "Verified addresses also received an email."
              )
            : data.email === "failed"
              ? tr(
                  "Néhány e-mailt nem sikerült elküldeni. Próbáld újra később.",
                  "Some emails could not be sent. Try again later."
                )
              : "")
      )
      open(false)
    } catch {
      warn(
        tr(
          "Nem sikerült elküldeni. Próbáld újra.",
          "Could not send. Please try again."
        )
      )
    }
    wait(false)
  }
  return (
    <>
      <section className="sales-panel reach-panel" id="reach">
        <h2>
          {rent
            ? tr(
                "Ők keresnek ilyen albérletet",
                "People looking for a rental like this"
              )
            : tr(
                "Ők keresnek ilyen otthont",
                "People looking for a home like this"
              )}
        </h2>
        <div className="reach-figure">
          <strong>{groupSize(report.buyers, en)}</strong>
          <span>
            {tr(
              "regisztrált kereső igényeihez és keretéhez illik",
              "registered searches match on needs and budget"
            )}
          </span>
        </div>
        <div className="reach-facts">
          <span>
            <b>{groupSize(report.reachable, en)}</b>{" "}
            {tr("kér ajánlatot hirdetőktől", "accept homes from advertisers")}
          </span>
          <span>
            <b>{groupSize(report.soon, en)}</b>{" "}
            {tr(
              "három hónapon belül költözne",
              "plan to move within three months"
            )}
          </span>
        </div>
        <div className="sales-buttons">
          <Button className="action" onClick={() => open(true)}>
            <Send />
            {report.sent
              ? tr("Küldés az új keresőknek", "Send to new matches")
              : tr("Elküldöm a keresőknek", "Send to matching people")}
          </Button>
          <ShareListing ad={ad} id={id} />
        </div>
        {result ? (
          <p role="status" className="reach-result">
            <Check size={16} /> {result}
          </p>
        ) : (
          report.sent && (
            <p className="reach-result">
              <Check size={16} />
              {tr("Eddig megkapta", "Delivered so far")} ·{" "}
              {groupSize(report.delivered, en)}
            </p>
          )
        )}
        <h3>
          {tr("Hányan férnek bele más áron?", "How many at a different price?")}
        </h3>
        <div className="demand-bars">
          {report.prices.map((p, i) => (
            <div key={p.amount} data-trial={i === 1}>
              <span>{sellerAmount(p.amount, rent, en)}</span>
              <i>
                <span style={{ width: ((p.buyers ?? 0) / most) * 100 + "%" }} />
              </i>
              <b>{p.buyers === null ? "< 5" : p.buyers + "+"}</b>
            </div>
          ))}
        </div>
        <p className="note">
          {tr(
            "Valódi, névtelen keresési profilok, akik hozzájárultak. A számokat ötösével, lefelé kerekítjük, 5 fő alatt nem mutatunk pontos adatot. A keresés nem vételi ajánlat.",
            "Real, anonymous search profiles shared with consent. Counts are rounded down to fives and hidden below 5. A search is not an offer."
          )}
        </p>
      </section>
      <section className="sales-panel">
        <div className="sales-line">
          <h2>{tr("A hirdetésed forgalma", "Your listing’s activity")}</h2>
          <small>{tr("30 nap", "30 days")}</small>
        </div>
        <div className="reach-measures">
          {figures.map(([Icon, name, count]) => (
            <div key={name}>
              <span>
                <Icon size={16} />
                {name}
              </span>
              <strong>{count}</strong>
            </div>
          ))}
        </div>
        {total ? (
          <>
            <div
              className="story-histogram"
              role="img"
              aria-label={
                tr(
                  "Napi látogatók az elmúlt 30 napban, összesen ",
                  "Daily visitors in the past 30 days, total "
                ) + total
              }
            >
              {series.map((s) => (
                <i
                  key={s.day}
                  title={day(s.day) + " · " + s.count}
                  style={{
                    height: s.count
                      ? Math.max(4, (s.count / peak) * 100) + "%"
                      : 0,
                  }}
                />
              ))}
            </div>
            <div className="sales-ticks reach-ticks">
              <span>{day(series[0]!.day)}</span>
              <span>
                {tr("Előző 30 nap", "Previous 30 days")} · {previous}
              </span>
              <span>{tr("Ma")}</span>
            </div>
          </>
        ) : (
          <p>
            {tr(
              "Még nem nézte meg senki. Küldd el a keresőknek, vagy oszd meg a hivatkozást.",
              "No visitors yet. Send it to matching people or share the link."
            )}
          </p>
        )}
        <p className="note">
          {tr(
            "Egy látogatót naponta egyszer számolunk. A saját megnyitásaid nem számítanak. A mentések és a megkeresések a teljes időszakra vonatkoznak.",
            "Each visitor counts once a day. Your own visits are excluded. Saves and enquiries cover the listing’s whole lifetime."
          )}
        </p>
      </section>
      {review && user && (
        <Modal
          title={tr("Elküldés a keresőknek", "Send to matching people")}
          onClose={() => {
            if (!busy) open(false)
          }}
        >
          {!user.verified ? (
            <VerifyEmail email={user.email} />
          ) : (
            <div className="stack">
              <div className="reach-mail">
                <small>{tr("Ezt látják", "What they see")}</small>
                <h3>{title(ad)}</h3>
                <span>
                  {tr(asking(ad))} · {ad.size} m² · {ad.rooms}{" "}
                  {tr("szoba", "rooms")}
                </span>
              </div>
              <p>
                {tr(
                  "Azok kapják meg, akiknek a helyszín, a típus, a szobaszám és a keret alapján megfelel, és kértek ajánlatot. Mindenki egyszer kapja meg. Árcsökkenésnél egy hét után újra elküldheted.",
                  "It goes to people whose location, property type, rooms and budget fit and who asked for homes. Each person receives it once. After a price drop you can send it again a week later."
                )}
              </p>
              <p>
                {tr(
                  "Nem látod, kik ők, amíg nem írnak neked. Ők a nyilvános hirdetést látják.",
                  "You won’t see who they are unless they message you. They see your public listing."
                )}
              </p>
              {error && <p role="alert">{error}</p>}
              <Button
                className="action"
                disabled={busy}
                onClick={() => void send()}
              >
                {busy ? tr("Küldés…", "Sending…") : tr("Küldés", "Send")}
              </Button>
            </div>
          )}
        </Modal>
      )}
    </>
  )
}

// Uses the seller's own mail or messaging app, so no provider is involved.
export function ShareListing({ ad, id }: { ad: Ad; id: string }) {
  const tr = useCopy()
  const [copied, copy] = useState(false)
  const link = () => location.origin + listingUrl(id)
  const facts = [
    title(ad),
    ad.size + " m²",
    ad.rooms + tr(" szoba", " rooms"),
    tr(asking(ad)),
  ].join(" · ")
  return (
    <>
      <button
        className="chip"
        onClick={() => {
          location.href =
            "mailto:?subject=" +
            encodeURIComponent(facts) +
            "&body=" +
            encodeURIComponent(
              tr(
                "Szia!\n\nEzt az otthont hirdetem, hátha érdekel téged vagy egy ismerősödet.\n\n",
                "Hi,\n\nI’m advertising this home and thought you or a friend might be interested.\n\n"
              ) +
                facts +
                "\n" +
                link()
            )
        }}
      >
        <Mail size={16} />
        {tr("E-mail ismerősnek", "Email a friend")}
      </button>
      <button
        className="chip"
        onClick={async () => {
          try {
            if (navigator.share && matchMedia("(pointer: coarse)").matches) {
              await navigator.share({ title: facts, url: link() })
              return
            }
            await navigator.clipboard.writeText(link())
            copy(true)
          } catch (error) {
            // Closing the system share sheet is not a failure.
            if (error instanceof DOMException && error.name === "AbortError")
              return
            window.prompt(tr("Hivatkozás másolása", "Copy link"), link())
          }
        }}
      >
        {copied ? <Check size={16} /> : <Share2 size={16} />}
        {copied ? tr("Másolva") : tr("Megosztás", "Share")}
      </button>
    </>
  )
}

type Turn = { q: string; a: string }
export function OwnLea({ ad, reach }: { ad: Ad; reach: Reach }) {
  const tr = useCopy()
  const en = tr("hu", "en") === "en"
  const [open, expand] = useState(false)
  const [message, write] = useState("")
  const [turns, add] = useState<Turn[]>([])
  const log = useRef<HTMLDivElement>(null)
  const tips = sellerAdvice(ad, en)
  function send(q: string) {
    add([...turns, { q, a: sellerAnswer(q, ad, reach.report, en) }])
    write("")
    requestAnimationFrame(() =>
      log.current?.scrollTo({ top: log.current.scrollHeight })
    )
  }
  const questions = [
    tr("Hányan keresnek ilyet?", "How many people want this?"),
    tr("Jó az ár?", "Is the price right?"),
    tr("Mit javítsak?", "What should I improve?"),
  ]
  return (
    <LeaPanel seller>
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
            <small>{title(ad)}</small>
            <p>{sellerIntro(ad, reach.report, en)}</p>
            {tips[0] && (
              <div className="sales-hint">
                <h3>{tr("Következő lépés")}</h3>
                <p>{tips[0]}</p>
              </div>
            )}
            <div aria-live="polite">
              {turns.map(({ q, a }, i) => (
                <div className="seller-turn" key={i}>
                  <p>{q}</p>
                  <p>{a}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="sales-questions">
            {questions.map((q) => (
              <button
                type="button"
                key={q}
                className="chip"
                onClick={() => send(q)}
              >
                {q}
              </button>
            ))}
          </div>
          <div className="sales-compose">
            <LeaInput
              history={turns.map((t) => t.q)}
              value={message}
              placeholder={tr("Kérdezz Leától…")}
              onChange={write}
              send={send}
            />
          </div>
        </div>
      </div>
    </LeaPanel>
  )
}

// Homes that matching advertisers sent to this buyer.
export function useNewOffers() {
  const offers = useCatalogue()?.offers ?? []
  const [seen, mark] = useStored<Record<string, number>>("seen-threads", {})
  return {
    offers,
    fresh: offers.filter((o) => seen[o.id] !== o.amount),
    acknowledge: () =>
      mark({
        ...seen,
        ...Object.fromEntries(offers.map((o) => [o.id, o.amount])),
      }),
  }
}
export function Offers() {
  const tr = useCopy()
  const en = tr("hu", "en") === "en"
  const { user } = useAccount()
  const [intent] = useStored<{ contact?: boolean; intent?: string } | null>(
    "intent",
    null
  )
  const { offers, fresh, acknowledge } = useNewOffers()
  const [gone, hide] = useState<string[]>([])
  const [error, warn] = useState("")
  const visible = offers.filter((o) => !gone.includes(o.id))
  const buyer = intent?.intent === "buy" || intent?.intent === "rent"
  async function dismiss(offer: string) {
    if (!user) return
    warn("")
    try {
      const response = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-account": user.id },
        body: JSON.stringify({ action: "dismiss", offer }),
      })
      if (!response.ok) throw Error()
      hide((ids) => [...ids, offer])
    } catch {
      warn(
        tr(
          "Nem sikerült a művelet. Próbáld újra.",
          "That didn’t work. Try again."
        )
      )
    }
  }
  if (!buyer && !visible.length) return null
  return (
    <section className="alert-stream stack" aria-labelledby="offers-title">
      <div className="actions">
        <h2 id="offers-title">
          {tr("Neked küldött otthonok", "Homes sent to you")} · {visible.length}
        </h2>
        {fresh.some((o) => !gone.includes(o.id)) && (
          <button className="chip" onClick={acknowledge}>
            {tr("Olvasottnak jelölöm", "Mark as read")}
          </button>
        )}
      </div>
      {!intent?.contact ? (
        <p className="note">
          {tr(
            "Kérheted, hogy a hirdetők elküldhessék a keresésedhez illő otthonokat. A nevedet és a címedet nem látják.",
            "Let advertisers send you homes that match your search. They never see your name or address."
          )}{" "}
          <a className="offer-settings" href="/?account=1&preferences=1">
            {tr("Bekapcsolom a profilomban", "Turn on in my profile")}
          </a>
        </p>
      ) : (
        <p className="note">
          {visible.length
            ? tr(
                "Ezek illenek a megadott igényeidhez. A hirdető csak akkor tudja meg, ki vagy, ha írsz neki.",
                "These fit your preferences. Advertisers only learn who you are if you message them."
              )
            : tr(
                "Bekapcsolva. Itt jelennek meg azok az otthonok, amelyeket a hirdetők küldenek neked.",
                "Turned on. Homes sent by advertisers will appear here."
              )}{" "}
          <a className="offer-settings" href="/?account=1&preferences=1">
            {tr("Beállítás", "Settings")}
          </a>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {visible.map((o) => (
        <div key={o.id} className="offer-row">
          <a href={listingUrl(o.listing)} className="update-link">
            <strong>
              {o.previous
                ? tr("Csökkent az ára", "Price reduced")
                : fresh.includes(o)
                  ? tr("Új", "New")
                  : tr("Megkaptad", "Received")}
            </strong>
            <span>{o.name}</span>
            <span>
              {o.previous && <del>{sellerAmount(o.previous, o.rent, en)}</del>}{" "}
              {sellerAmount(o.amount, o.rent, en)}
            </span>
          </a>
          <button className="inline" onClick={() => void dismiss(o.id)}>
            {tr("Nem érdekel", "Not interested")}
          </button>
        </div>
      ))}
    </section>
  )
}

// Counts one view per visitor and day. The key lives only in this tab's session.
export function useViewCount(id: string) {
  useEffect(() => {
    if (!listingId(id)) return
    try {
      const storage = "lot:visitor"
      const visitor = sessionStorage.getItem(storage) ?? crypto.randomUUID()
      sessionStorage.setItem(storage, visitor)
      void fetch("/api/views", {
        method: "POST",
        body: JSON.stringify({ id, visitor }),
        keepalive: true,
      }).catch(() => {})
    } catch {
      // Private browsing can block storage. Viewing the home still works.
    }
  }, [id])
}
