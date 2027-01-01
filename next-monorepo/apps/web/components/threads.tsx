import { useStored } from "@/lib/account-store"
import { useState, useEffect } from "react"
import { CalendarDays, RefreshCw } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { ReportButton } from "./safety"
import { useWorkflow } from "./use-workflow"
import { appointment, type Thread, type Reply } from "@/lib/threads"
import { listingUrl } from "@/lib/publication"
import { useCopy } from "./language"

export function Threads({ listing }: { listing?: string }) {
  const tr = useCopy()
  const { data, request, error, busy } = useWorkflow<Thread[]>("threads")
  const threads = data?.filter((t) => !listing || t.listing === listing)
  const format = (s: string) =>
    new Date(s).toLocaleString(tr("hu-HU", "en-GB"), {
      dateStyle: "medium",
      timeStyle: "short",
    })
  return (
    <section className="mailbox stack">
      <div className="actions">
        <strong>
          {listing
            ? tr("Érdeklődők", "Enquiries")
            : tr("Beszélgetések", "Conversations")}{" "}
          {threads?.length}
        </strong>
        <button
          type="button"
          className="chip"
          disabled={busy}
          onClick={() => request()}
        >
          <RefreshCw size={15} />
          {tr("Frissítés", "Refresh")}
        </button>
      </div>
      {!data && !error && <p role="status">{tr("Betöltés…", "Loading…")}</p>}
      {threads?.length === 0 && (
        <p>
          {tr(
            "Még nincs üzeneted. Az érdeklődések és a válaszok itt jelennek meg.",
            "Your enquiries and replies will appear here."
          )}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {threads?.map((t) => (
        <Conversation
          key={t.id}
          thread={t}
          format={format}
          busy={busy}
          block={(enabled) =>
            request({ action: "block", thread: t.id, enabled })
          }
          send={(kind, body, visit) =>
            request({
              action: "respond",
              thread: t.id,
              version: t.messages.length,
              kind,
              body,
              visit,
            })
          }
        />
      ))}
    </section>
  )
}

function Conversation({
  thread: t,
  format,
  busy,
  send,
  block,
}: {
  thread: Thread
  format: (s: string) => string
  busy: boolean
  block: (enabled: boolean) => Promise<unknown>
  send: (kind: Reply["kind"], body?: string, visit?: string) => Promise<unknown>
}) {
  const tr = useCopy()
  const [body, write] = useState("")
  const [expanded, expand] = useState(false)
  const [date, choose] = useState("")
  const [proposing, plan] = useState(false)
  const [closing, close] = useState(false)
  const [blocking, confirmBlock] = useState(false)
  const open = t.active && !t.blocked
  const [seen, mark] = useStored<Record<string, number>>("seen-threads", {})
  const state = appointment(t.messages)
  const upcoming = state.visit && Date.parse(state.visit) > Date.now()
  const suggest = proposing && !upcoming
  const other = t.gone
    ? tr("Törölt fiók", "Deleted account")
    : (t.email ?? tr("Hirdető", "Advertiser"))
  const last = t.messages.at(-1)!
  const descriptions = {
    propose: tr("Javasolt bejárás", "Proposed viewing"),
    confirm: tr("Bejárás megerősítve", "Viewing confirmed"),
    cancel: tr("Időpont lemondva", "Viewing cancelled"),
    close: tr("Beszélgetés lezárva", "Conversation closed"),
    reply: "",
  }
  const unread = !last.mine && (seen[t.id] ?? 0) < t.messages.length
  useEffect(() => {
    if (expanded && unread) mark({ ...seen, [t.id]: t.messages.length })
  }, [expanded, unread, mark, seen, t.id, t.messages.length])
  return (
    <details
      className="conversation"
      onToggle={(e) => expand(e.currentTarget.open)}
    >
      <summary>
        {unread && <b className="new-message">{tr("Új", "New")}</b>}
        <strong>
          {t.active ? t.title : tr("Lezárt hirdetés", "Unavailable listing")}
        </strong>
        <small>
          {other} · {format(last.created)}
        </small>
        <span>
          {last.mine ? tr("Te", "You") : tr("Partner", "Contact")} ·{" "}
          {last.body || descriptions[last.kind]}
        </span>
      </summary>
      <div className="stack">
        {t.active && t.listing && (
          <a href={listingUrl(t.listing)} className="textlink">
            {tr("Hirdetés megnyitása", "Open listing")}
          </a>
        )}
        <div className="thread-log">
          {t.messages.map((m, i) => (
            <div key={i} data-mine={m.mine}>
              <small>
                {m.mine ? tr("Te", "You") : other} · {format(m.created)}
              </small>
              {m.kind !== "reply" && (
                <b>
                  {descriptions[m.kind]} {m.visit && format(m.visit)}
                </b>
              )}
              {m.body && <p>{m.body}</p>}
            </div>
          ))}
        </div>
        {state.closed ? (
          <p>
            {t.gone
              ? tr(
                  "Ez a felhasználó törölte a fiókját. A megbeszélt bejárás is elmarad.",
                  "This person deleted their account. Any planned viewing is off."
                )
              : descriptions.close}
          </p>
        ) : (
          <>
            {upcoming && state.visit && (
              <div className="visit-box stack">
                <strong>
                  {state.confirmed
                    ? descriptions.confirm
                    : descriptions.propose}{" "}
                  · {format(state.visit)}
                </strong>
                <div className="pair-actions">
                  {open && state.canConfirm && (
                    <button
                      className="chip"
                      disabled={busy}
                      onClick={() => send("confirm")}
                    >
                      {tr("Elfogadom", "Confirm viewing")}
                    </button>
                  )}
                  <button
                    className="chip"
                    disabled={busy}
                    onClick={() => send("cancel")}
                  >
                    {tr("Lemondás", "Cancel viewing")}
                  </button>
                </div>
              </div>
            )}
            {t.blocked && (
              <p role="status">
                {t.blocked === "mine"
                  ? tr(
                      "Letiltottad ezt a felhasználót. Nem tudtok egymásnak írni.",
                      "You blocked this person. Neither of you can send messages."
                    )
                  : tr(
                      "Ebben a beszélgetésben most nem lehet üzenetet küldeni.",
                      "Messages can’t be sent in this conversation."
                    )}
              </p>
            )}
            {open && (
              <form
                className="stack"
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (
                    await send(
                      suggest ? "propose" : "reply",
                      body,
                      suggest ? new Date(date).toISOString() : undefined
                    )
                  ) {
                    write("")
                    choose("")
                    plan(false)
                  }
                }}
              >
                <textarea
                  aria-label={tr("Válasz", "Reply")}
                  placeholder={tr("Írj választ…", "Write a reply…")}
                  disabled={busy}
                  required={!suggest}
                  maxLength={700}
                  rows={2}
                  value={body}
                  onChange={(e) => write(e.target.value)}
                />
                {proposing && !upcoming && (
                  <label>
                    {tr("Időpont", "Viewing")} ·{" "}
                    {Intl.DateTimeFormat().resolvedOptions().timeZone}
                    <input
                      type="datetime-local"
                      value={date}
                      onChange={(e) => choose(e.target.value)}
                      required
                    />
                  </label>
                )}
                <div className="pair-actions">
                  <Button
                    className="action"
                    disabled={busy || (!suggest && !body.trim())}
                    type="submit"
                  >
                    {suggest
                      ? tr("Javaslat küldése", "Send proposal")
                      : tr("Küldés", "Send")}
                  </Button>
                  {!upcoming && (
                    <button
                      type="button"
                      className="chip"
                      onClick={() => plan(!proposing)}
                    >
                      <CalendarDays size={15} />
                      {proposing
                        ? tr("Mégse", "Cancel")
                        : tr("Időpontjavaslat", "Suggest a viewing")}
                    </button>
                  )}
                </div>
              </form>
            )}
            {!upcoming && (
              <div className="pair-actions">
                <button
                  className="textlink"
                  disabled={busy}
                  onClick={() => (closing ? send("close") : close(true))}
                >
                  {closing
                    ? tr(
                        "Végleges lezárás mindkét félnek",
                        "Permanently close for both"
                      )
                    : tr("Beszélgetés lezárása", "Close conversation")}
                </button>
                {closing && (
                  <button className="chip" onClick={() => close(false)}>
                    {tr("Mégse", "Cancel")}
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {!t.gone && (
          <div className="safety-actions">
            <ReportButton target={{ thread: t.id }} />
            {blocking && t.blocked !== "mine" ? (
              <>
                <p>
                  {tr(
                    "Nem írhattok egymásnak, és nem kaptok egymás hirdetéseiről ajánlatot.",
                    "You won’t be able to message each other or receive each other’s homes."
                  )}
                  {!t.email &&
                    " " +
                      tr(
                        "Az e-mail-címedet, amelyet már megosztottál, továbbra is ismeri.",
                        "They still have the email address you shared."
                      )}
                </p>
                <button
                  type="button"
                  className="chip"
                  disabled={busy}
                  onClick={async () => {
                    await block(true)
                    confirmBlock(false)
                  }}
                >
                  {tr("Letiltás", "Block")}
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={() => confirmBlock(false)}
                >
                  {tr("Mégse", "Cancel")}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="textlink"
                disabled={busy}
                onClick={() =>
                  t.blocked === "mine" ? block(false) : confirmBlock(true)
                }
              >
                {t.blocked === "mine"
                  ? tr("Letiltás feloldása", "Unblock")
                  : tr("Felhasználó letiltása", "Block person")}
              </button>
            )}
          </div>
        )}
      </div>
    </details>
  )
}
