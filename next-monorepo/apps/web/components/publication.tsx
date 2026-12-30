import { VerifyEmail } from "./verify-email"
import { Threads } from "./threads"
import { useState } from "react"
import { Mail, ArrowUpRight } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Modal } from "@workspace/ui/components/dialog"
import { useAccount } from "@/lib/account-store"
import { useCatalogue } from "@/lib/public-catalogue"
import { submit } from "@/lib/listing-client"
import { listingUrl } from "@/lib/publication"
import { title, asking, type Ad } from "@/lib/seller"
import type { Home } from "@/lib/homes"
import { useCopy } from "./language"

function Message({ error }: { error: string }) {
  const tr = useCopy()
  if (!error) return null
  const messages: Record<string, string> = {
    photo: tr(
      "Csak saját fotóval teheted közzé. Távolítsd el a mintaképeket.",
      "Upload your own photos and remove all sample images before publishing."
    ),
    invalid: tr(
      "Ellenőrizd az adatokat, a leírást és a fotókat.",
      "Check the property fields, description and photos."
    ),
    location: tr(
      "Add meg a település pontos magyar nevét, Budapesten a kerületet is.",
      "Use the official Hungarian town name and include the district in Budapest."
    ),
    verify: tr(
      "Előbb erősítsd meg az e-mail-címedet.",
      "Verify your email address first."
    ),
    already_sent: tr(
      "Már küldtél érdeklődést erre a hirdetésre.",
      "You already contacted this advertiser about this listing."
    ),
    conflict: tr(
      "A hirdetés megváltozott. Frissítsd az oldalt. Az ügylet típusának váltásához hozz létre új hirdetést.",
      "Reload to check the latest version. To switch between sale and rent, create a new listing."
    ),
    removed: tr(
      "A moderátor eltávolította ezt a hirdetést, ezért nem teheted újra közzé.",
      "A moderator removed this listing, so it can’t be published again."
    ),
    suspended: tr(
      "A fiókodat felfüggesztettük. Most nem hirdethetsz és nem küldhetsz üzenetet.",
      "Your account is suspended. You can’t publish or send messages."
    ),
    blocked: tr(
      "Ennek a hirdetőnek nem tudsz üzenetet küldeni.",
      "You can’t message this advertiser."
    ),
    limit: tr(
      "Elérted a korlátot. Próbáld később.",
      "Limit reached. Try again later."
    ),
  }
  return (
    <p role="alert">
      {messages[error] ??
        tr(
          "Nem sikerült a művelet. Frissítsd az oldalt és próbáld újra.",
          "Could not complete the request. Refresh and try again."
        )}
    </p>
  )
}

export function PublishControls({ ad }: { ad: Ad }) {
  const tr = useCopy()
  const store = useAccount()
  const feed = useCatalogue()
  const record = feed?.mine.find((p) => p.draft === ad.id)
  const [confirm, show] = useState(false)
  const [busy, wait] = useState(false)
  const [error, warn] = useState("")
  if (!store.user)
    return (
      <a className="textlink" href="/?account=1&seller=1">
        {tr("Jelentkezz be a közzétételhez", "Sign in to publish")}
      </a>
    )
  if (!feed) return <Message error="unavailable" />
  if (feed.suspended || record?.removed)
    return (
      <div className="publication">
        <Message error={feed.suspended ? "suspended" : "removed"} />
      </div>
    )
  const label = record?.active
    ? tr("Nyilvános hirdetés frissítése", "Update public listing")
    : tr("Közzététel", "Publish")
  async function send(action: "publish" | "withdraw") {
    if (busy || !store.user) return
    wait(true)
    warn("")
    const error = (await store.flush())
      ? await submit(store.user.id, {
          action,
          draft: ad.id,
          version: record?.version ?? 0,
          revision: store.revision("seller-v1"),
        })
      : "failed"
    if (error) {
      warn(error)
      wait(false)
      return
    }
    location.reload()
  }
  return (
    <div className="publication">
      <p>
        {record?.active
          ? tr(
              "Nyilvános. A mentett változtatások csak frissítés után jelennek meg.",
              "Public. Saved edits stay private until you update the public listing."
            )
          : tr(
              "Privát. Csak te látod.",
              "Private. Only you can see this listing."
            )}
      </p>
      <div className="sales-buttons">
        {!ad.paused && (
          <Button
            className="action"
            disabled={busy}
            onClick={() => {
              warn("")
              show(true)
            }}
          >
            {label}
          </Button>
        )}
        {record?.active && (
          <>
            <a className="chip" href={listingUrl(record.id)}>
              {tr("Megnyitás", "View listing")} <ArrowUpRight size={15} />
            </a>
            <button
              className="chip"
              disabled={busy}
              onClick={() => send("withdraw")}
            >
              {tr("Levétel a weboldalról", "Unpublish")}
            </button>
          </>
        )}
      </div>
      {!confirm && <Message error={error} />}
      {confirm && (
        <Modal
          title={label}
          onClose={() => {
            if (!busy) show(false)
          }}
        >
          {!store.user.verified ? (
            <VerifyEmail email={store.user.email} />
          ) : (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                void send("publish")
              }}
            >
              <strong>
                {title(ad)} · {asking(ad)}
              </strong>
              <p>
                {tr(
                  "A hirdetés szövegét, adatait, fotóit és alaprajzát bárki láthatja. Az érdeklődők az oldalon írhatnak neked. A fiókod adatai privátak maradnak.",
                  "Anyone can view the property details, description, photos and floor plan. Buyers can message you on the site. Your account details remain private."
                )}
              </p>
              <label className="consent-line">
                <input type="checkbox" required />
                {tr(
                  "Jogosult vagyok a hirdetés és a képek közzétételére.",
                  "I have permission to publish this listing and its images."
                )}
              </label>
              <Message error={error} />
              <Button type="submit" className="action" disabled={busy}>
                {busy ? tr("Mentés…", "Saving…") : label}
              </Button>
            </form>
          )}
        </Modal>
      )}
    </div>
  )
}

export function EnquiryButton({ home }: { home: Home }) {
  const tr = useCopy()
  const { user } = useAccount()
  const mine = useCatalogue()?.mine.find((r) => r.id === home.id)
  const [open, show] = useState(false)
  const [busy, wait] = useState(false)
  const [sent, done] = useState(false)
  const [error, warn] = useState("")
  if (mine)
    return (
      <a className="chip" href={"/?view=elado&tab=leads&ad=" + mine.draft}>
        {tr("Érdeklődők", "Enquiries")}
      </a>
    )
  if (!user)
    return (
      <a
        className="chip"
        href={"/?account=1&contact=" + encodeURIComponent(home.id)}
      >
        {tr(
          "Jelentkezz be az üzenetküldéshez",
          "Sign in to message the advertiser"
        )}
      </a>
    )
  return (
    <>
      <Button className="action" onClick={() => show(true)}>
        <Mail />
        {tr("Üzenet írása", "Contact advertiser")}
      </Button>
      {open && (
        <Modal
          title={tr("Kapcsolatfelvétel", "Contact advertiser")}
          onClose={() => {
            if (!busy) show(false)
          }}
        >
          {!user.verified ? (
            <VerifyEmail email={user.email} />
          ) : sent || error === "already_sent" ? (
            <div className="stack">
              <p role="status">
                {tr(
                  "A hirdető megkapta az érdeklődésedet.",
                  "Your enquiry is in the advertiser’s inbox."
                )}
              </p>
              <a className="chip" href="/?account=1&tab=messages">
                {tr("Üzenetek megnyitása", "Open messages")}
              </a>
            </div>
          ) : (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault()
                if (busy) return
                wait(true)
                const error = await submit(user.id, {
                  action: "enquire",
                  id: home.id,
                  version: home.liveVersion,
                  message: new FormData(e.currentTarget).get("message"),
                  shareEmail: true,
                })
                wait(false)
                warn(error)
                if (!error) done(true)
              }}
            >
              <p>
                {home.city} · {home.area} · {home.size} m²
              </p>
              <label>
                {tr("Üzenet", "Message")}
                <textarea required name="message" rows={4} maxLength={700} />
              </label>
              <label className="consent-line">
                <input required type="checkbox" />
                {tr(
                  "Megosztom az e-mail-címemet a hirdetővel, hogy válaszolhasson.",
                  "Share my email with the advertiser so they can reply."
                )}{" "}
                {user.email}
              </label>
              <Message error={error} />
              <Button className="action" type="submit" disabled={busy}>
                {busy ? tr("Küldés…", "Sending…") : tr("Küldés", "Send")}
              </Button>
            </form>
          )}
        </Modal>
      )}
    </>
  )
}

export function Inbox({ draft }: { draft: string }) {
  const tr = useCopy()
  const key = useCatalogue()?.mine.find((r) => r.draft === draft)?.id
  return key ? (
    <Threads listing={key} />
  ) : (
    <p>{tr("Még nincs beérkezett üzenet.", "No messages yet.")}</p>
  )
}
