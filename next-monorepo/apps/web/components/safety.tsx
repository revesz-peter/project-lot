import { useState } from "react"
import { useRouter } from "next/navigation"
import { Flag } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Modal } from "@workspace/ui/components/dialog"
import { useAccount } from "@/lib/account-store"
import { submit } from "@/lib/listing-client"
import { listingUrl } from "@/lib/publication"
import {
  reasons,
  type Decision,
  type Moderation,
  type Reason,
  type Report,
} from "@/lib/safety"
import { useWorkflow } from "./use-workflow"
import { useCopy } from "./language"

function useReasons(): Record<Reason, string> {
  const tr = useCopy()
  return {
    scam: tr("Csalásgyanús", "Suspected scam"),
    false: tr("Valótlan adatok vagy képek", "False details or photos"),
    taken: tr("Már nem elérhető", "No longer available"),
    abuse: tr("Sértő vagy zaklató", "Offensive or harassing"),
    other: tr("Más ok", "Something else"),
  }
}

export function ReportButton({
  target,
}: {
  target: { id: string } | { thread: string }
}) {
  const tr = useCopy()
  const names = useReasons()
  const { user } = useAccount()
  const [open, show] = useState(false)
  const [busy, wait] = useState(false)
  const [sent, done] = useState(false)
  const [error, warn] = useState("")
  const [reason, choose] = useState<Reason | "">("")
  const talking = "thread" in target
  const label = talking
    ? tr("Beszélgetés jelentése", "Report conversation")
    : tr("Hirdetés jelentése", "Report listing")
  if (!user)
    return talking ? null : (
      <a
        className="textlink report-link"
        href={"/?account=1&contact=" + encodeURIComponent(target.id)}
      >
        <Flag size={14} />
        {tr("Jelentkezz be a jelentéshez", "Sign in to report")}
      </a>
    )
  return (
    <>
      <button
        type="button"
        className="textlink report-link"
        onClick={() => {
          warn("")
          show(true)
        }}
      >
        <Flag size={14} />
        {label}
      </button>
      {open && (
        <Modal
          title={label}
          onClose={() => {
            if (!busy) show(false)
          }}
        >
          {sent ? (
            <p role="status">
              {tr(
                "Köszönjük, megkaptuk. Egy moderátor átnézi. A másik fél nem tudja meg, ki jelentette.",
                "Thank you. A moderator will review it. The other person won’t learn who reported it."
              )}
            </p>
          ) : (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault()
                if (busy) return
                const note = new FormData(e.currentTarget).get("note")
                wait(true)
                const error = await submit(user.id, {
                  action: "report",
                  ...target,
                  reason,
                  note,
                })
                wait(false)
                warn(error)
                if (!error) done(true)
              }}
            >
              <fieldset className="report-reasons">
                <legend>{tr("Mi a gond?", "What’s wrong?")}</legend>
                {reasons.map((r) => (
                  <label key={r}>
                    <input
                      type="radio"
                      name="reason"
                      required
                      checked={reason === r}
                      onChange={() => choose(r)}
                    />
                    {names[r]}
                  </label>
                ))}
              </fieldset>
              <label>
                {reason === "other"
                  ? tr("Részletek", "Details")
                  : tr("Részletek (nem kötelező)", "Details (optional)")}
                <textarea
                  name="note"
                  rows={3}
                  maxLength={500}
                  required={reason === "other"}
                />
              </label>
              {talking && (
                <p className="note">
                  {tr(
                    "A moderátor elolvashatja ezt a beszélgetést.",
                    "The moderator will be able to read this conversation."
                  )}
                </p>
              )}
              {error && (
                <p role="alert">
                  {error === "limit"
                    ? tr(
                        "Ma már több jelentést küldtél. Próbáld holnap.",
                        "You’ve reached today’s report limit. Try again tomorrow."
                      )
                    : tr(
                        "Nem sikerült elküldeni. Próbáld újra később.",
                        "Could not send the report. Try again later."
                      )}
                </p>
              )}
              <Button className="action" type="submit" disabled={busy}>
                {busy
                  ? tr("Küldés…", "Sending…")
                  : tr("Jelentés küldése", "Send report")}
              </Button>
            </form>
          )}
        </Modal>
      )}
    </>
  )
}

export function ModerationQueue() {
  const tr = useCopy()
  const names = useReasons()
  const router = useRouter()
  const { data, request, error, busy } = useWorkflow<Moderation>("moderation")
  // Refresh the page's feed too, so the tab count and listings follow.
  async function act(body: Record<string, unknown>) {
    if (await request(body)) router.refresh()
  }
  const date = (s: string) =>
    new Date(s).toLocaleString(tr("hu-HU", "en-GB"), {
      dateStyle: "medium",
      timeStyle: "short",
    })
  return (
    <section className="mailbox stack moderation">
      {!data && !error && <p role="status">{tr("Betöltés…", "Loading…")}</p>}
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <h2>
            {tr("Nyitott jelentések", "Open reports")} {data.reports.length}
          </h2>
          {!data.reports.length && (
            <p>{tr("Nincs teendő.", "Nothing to review.")}</p>
          )}
          {data.reports.map((r) => (
            <ReportCard
              key={r.id}
              report={r}
              reason={names[r.reason]}
              date={date}
              busy={busy}
              decide={(decision) =>
                act({ action: "moderate", report: r.id, decision })
              }
            />
          ))}
          {data.sanctions.length > 0 && (
            <h2>{tr("Érvényes döntések", "Active decisions")}</h2>
          )}
          {data.sanctions.map((s) => (
            <div className="report-card stack" key={s.id}>
              <strong>
                {s.account
                  ? tr("Felfüggesztett fiók", "Suspended account")
                  : tr("Eltávolított hirdetés", "Removed listing")}
              </strong>
              <small>
                {names[s.reason]} · {date(s.created)}
              </small>
              {s.title && <p>{s.title}</p>}
              {!s.own && (
                <div>
                  <button
                    className="chip"
                    disabled={busy}
                    onClick={() => act({ action: "lift", sanction: s.id })}
                  >
                    {tr("Visszavonás", "Lift")}
                  </button>
                </div>
              )}
            </div>
          ))}
        </>
      )}
    </section>
  )
}

function ReportCard({
  report: r,
  reason,
  date,
  busy,
  decide,
}: {
  report: Report
  reason: string
  date: (s: string) => string
  busy: boolean
  decide: (decision: Decision) => Promise<unknown>
}) {
  const tr = useCopy()
  const [pending, ask] = useState<"removed" | "suspended" | null>(null)
  return (
    <article className="report-card stack">
      <strong>{reason}</strong>
      <small>
        {date(r.created)}
        {r.others > 0 &&
          " · " +
            tr(`további ${r.others} nyitott jelentés`, `${r.others} more open`)}
        {r.before > 0 &&
          " · " +
            tr(
              `${r.before} korábbi döntés`,
              `${r.before} earlier decision${r.before > 1 ? "s" : ""}`
            )}
      </small>
      {r.note && <p>„{r.note}”</p>}
      <p>
        {r.active ? (
          <a className="textlink" href={listingUrl(r.listing)}>
            {r.title}
          </a>
        ) : (
          <>
            {r.title} · {tr("nem nyilvános", "not public")}
          </>
        )}
      </p>
      {r.description && (
        <details>
          <summary>{tr("Hirdetés szövege", "Listing text")}</summary>
          <p>{r.description}</p>
        </details>
      )}
      {r.messages && (
        <details>
          <summary>
            {tr("Beszélgetés", "Conversation")} · {r.messages.length}
          </summary>
          <div className="thread-log">
            {r.messages.map((m, i) => (
              <div key={i} data-mine={!m.accused}>
                <small>
                  {m.accused
                    ? tr("Bejelentett fél", "Reported person")
                    : tr("Bejelentő", "Reporter")}{" "}
                  · {date(m.created)}
                </small>
                <p>
                  {m.body ||
                    (m.kind === "close"
                      ? tr("Beszélgetés lezárva", "Conversation closed")
                      : tr("Időpont-egyeztetés", "Viewing update"))}
                </p>
              </div>
            ))}
          </div>
        </details>
      )}
      {r.own ? (
        <p className="note">
          {tr(
            "Ez a te fiókodról szól, másik moderátor dönthet róla.",
            "This is about your own account. Another moderator must decide."
          )}
        </p>
      ) : pending ? (
        <>
          <p>
            {pending === "removed"
              ? tr(
                  "A hirdetés lekerül, és nem tehető újra közzé, amíg vissza nem vonod.",
                  "The listing comes down and can’t be published again until you lift this."
                )
              : tr(
                  "Minden hirdetése lekerül. Nem hirdethet és nem írhat, amíg vissza nem vonod.",
                  "All their listings come down. They can’t advertise or send messages until you lift this."
                )}
          </p>
          <div className="pair-actions">
            <Button
              className="action"
              disabled={busy}
              onClick={() => decide(pending)}
            >
              {pending === "removed"
                ? tr("Hirdetés eltávolítása", "Remove listing")
                : tr("Fiók felfüggesztése", "Suspend account")}
            </Button>
            <button className="chip" onClick={() => ask(null)}>
              {tr("Mégse", "Cancel")}
            </button>
          </div>
        </>
      ) : (
        <div className="pair-actions">
          <button
            className="chip"
            disabled={busy}
            onClick={() => decide("dismissed")}
          >
            {tr("Rendben van", "No action needed")}
          </button>
          {!r.messages && (
            <button className="chip" onClick={() => ask("removed")}>
              {tr("Eltávolítás…", "Remove…")}
            </button>
          )}
          <button className="chip" onClick={() => ask("suspended")}>
            {tr("Felfüggesztés…", "Suspend…")}
          </button>
        </div>
      )}
    </article>
  )
}
