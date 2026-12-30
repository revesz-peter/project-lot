import { useWorkflow } from "./use-workflow"
import { VerifyEmail } from "./verify-email"
import type { PairState } from "@/lib/pair-db"
import { useCopy } from "./language"
import { useState } from "react"
import { useSearchParams } from "next/navigation"
import Image from "next/image"
import { Star, Users, Copy, Check, Plus, X } from "lucide-react"
import { useAccount, useStored } from "@/lib/account-store"
import { lanes } from "@/lib/board"
import { homePrice, homePhoto, type Home } from "@/lib/homes"

type Vote = { id: string; mine: number; partner: number; stage: number }
const mutual = (v: Vote) => v.mine >= 4 && v.partner >= 4
// Share only known mock inventory IDs, votes and stages. Keep personal notes and identities private.
function decode(text: string, homes: Home[]) {
  const rows: Vote[] = []
  for (const s of text.split(",").slice(0, homes.length)) {
    const [id, score] = s.split(".")
    if (
      !id ||
      !score ||
      !homes.some((h) => h.id === id) ||
      rows.some((v) => v.id === id) ||
      !/^[0-5][0-5][0-2]$/.test(score)
    )
      continue
    rows.push({ id, mine: +score[1]!, partner: +score[0]!, stage: +score[2]! })
  }
  return rows
}
type BoardProps = { homes: Home[]; ids: string[]; open: (h: Home) => void }

export function SharedBoard(props: BoardProps) {
  const { user } = useAccount()
  const tr = useCopy()
  const params = useSearchParams()
  const [expanded, toggle] = useState(!user && params.has("pair"))
  const [demo, preview] = useState(false)
  return (
    <details
      className="disclose joint"
      open={expanded}
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>
        <Users size={17} />
        {tr("Közös lista", "Shared board")}
      </summary>
      {expanded &&
        (!user ? (
          <div className="pair-actions">
            <a className="chip" href="/?account=1">
              {tr(
                "Jelentkezz be a közös kereséshez",
                "Sign in to share a board"
              )}
            </a>
            <button className="textlink" onClick={() => preview(!demo)}>
              {tr("Demó", "Demo")}
            </button>
          </div>
        ) : user.verified ? (
          <ConnectedBoard {...props} />
        ) : (
          <VerifyEmail email={user.email} />
        ))}
      {expanded && !user && (demo || params.has("pair")) && (
        <PreviewBoard
          {...props}
          homes={props.homes.filter((h) => !h.liveVersion)}
        />
      )}
    </details>
  )
}

function PreviewBoard({ homes, ids, open }: BoardProps) {
  const tr = useCopy()
  const params = useSearchParams()
  const [votes, store] = useStored<Vote[]>("pair", [])
  const known = (v: Vote) => homes.some((h) => h.id === v.id)
  const rows = votes.filter(known)
  const rent = !!homes[0]?.lease
  const [partner, asPartner] = useState(false)
  const [filter, only] = useState(false)
  const [link, setLink] = useState("")
  const [copied, confirm] = useState(false)
  const incoming = decode(params.get("pair") ?? "", homes)
  const remaining = homes.filter(
    (h) => ids.includes(h.id) && !rows.some((r) => r.id === h.id)
  )
  const matches = rows.filter(mutual)
  function save(next: Vote[]) {
    setLink("")
    confirm(false)
    if (!next.some(mutual)) only(false)
    return store([...votes.filter((v) => !known(v)), ...next])
  }
  function update(id: string, patch: Partial<Vote>) {
    save(rows.map((v) => (v.id === id ? { ...v, ...patch } : v)))
  }
  function dismiss() {
    const url = new URL(location.href)
    url.searchParams.delete("pair")
    history.replaceState(history.state, "", url)
  }
  async function share() {
    const url = new URL(location.pathname, location.origin)
    url.searchParams.set("view", rent ? "kiado" : "kedvencek")
    if (rent) url.searchParams.set("saved", "1")
    url.searchParams.set(
      "pair",
      rows.map((v) => v.id + "." + v.mine + v.partner + v.stage).join(",")
    )
    setLink(url.href)
    try {
      await navigator.clipboard.writeText(url.href)
      confirm(true)
    } catch {
      confirm(false)
    }
  }
  return (
    <details
      className="disclose joint"
      open={incoming.length ? true : undefined}
    >
      <summary>
        <Users size={17} />
        {tr("Közös lista")}{" "}
        {rows.length > 0 && (
          <b>
            {rows.length} {tr("otthon ·")} {matches.length}{" "}
            {tr("közös kedvenc")}
          </b>
        )}
      </summary>
      {incoming.length > 0 && (
        <div className="joint-incoming">
          <strong>
            {tr("Megosztott lista ·")} {incoming.length} {tr("otthon")}
          </strong>
          <p>
            Az átvétel frissíti a társad értékeléseit és a közös állapotokat. A
            saját szavazataid megmaradnak.
          </p>
          <button
            type="button"
            className="chip"
            onClick={() => {
              if (
                save([
                  ...incoming.map((v) => ({
                    ...v,
                    mine: rows.find((x) => x.id === v.id)?.mine ?? v.mine,
                  })),
                  ...rows.filter((x) => !incoming.some((v) => x.id === v.id)),
                ])
              )
                dismiss()
            }}
          >
            {tr("Lista átvétele")}
          </button>{" "}
          <button type="button" className="chip" onClick={dismiss}>
            {tr("Mégse")}
          </button>
        </div>
      )}
      <p>
        Válaszd ki, melyik mentett otthont néznétek meg együtt. Ha mindketten
        legalább négy csillagot adtok, közös kedvenc lesz.
      </p>
      <div className="pair-actions">
        {remaining.map((h) => (
          <button
            type="button"
            className="chip"
            key={h.id}
            onClick={() => {
              only(false)
              save([...rows, { id: h.id, mine: 0, partner: 0, stage: 0 }])
            }}
          >
            <Plus size={14} />
            {h.area || h.city}
          </button>
        ))}
      </div>
      {!ids.length && !rows.length && (
        <p>
          {tr(
            "Először ments el egy otthont a könyvjelzővel.",
            "Bookmark a home first to add it here."
          )}
        </p>
      )}
      {!!rows.length && (
        <>
          <div className="pair-actions">
            <button
              className="chip"
              type="button"
              aria-pressed={!partner}
              onClick={() => asPartner(false)}
            >
              {tr("Én értékelek")}
            </button>
            <button
              className="chip"
              type="button"
              aria-pressed={partner}
              onClick={() => asPartner(true)}
            >
              {tr("Társam értékel")}
            </button>
            <button
              className="chip"
              type="button"
              aria-pressed={filter}
              disabled={!matches.length}
              onClick={() => only(!filter)}
            >
              {tr("Közös kedvencek (")}
              {matches.length})
            </button>
          </div>
          {(filter ? matches : rows).map((v) => {
            const h = homes.find((x) => x.id === v.id)!
            const key = partner ? "partner" : "mine"
            return (
              <div key={v.id} className="pair-home">
                <button
                  type="button"
                  className="pair-title"
                  onClick={() => open(h)}
                >
                  <Image
                    src={homePhoto(h, 0)}
                    width={64}
                    height={48}
                    alt=""
                    unoptimized
                  />
                  <span>
                    <strong>{h.area || h.city}</strong>
                    <small>{homePrice(h)}</small>
                  </span>
                </button>
                <div>
                  <div className="vote-stars">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={h.area + " · " + n + tr(" csillag")}
                        aria-pressed={v[key] === n}
                        onClick={() =>
                          update(v.id, { [key]: v[key] === n ? 0 : n })
                        }
                      >
                        <Star
                          size={18}
                          fill={v[key] >= n ? "currentColor" : "none"}
                        />
                      </button>
                    ))}
                  </div>
                  <small>
                    {tr("Én ·")} {v.mine || "–"} {tr("/ Társam ·")}{" "}
                    {v.partner || "–"} {mutual(v) && tr(" · Közös kedvenc")}
                  </small>
                </div>
                <select
                  aria-label={h.area + tr(" közös állapota")}
                  value={v.stage}
                  onChange={(e) => update(h.id, { stage: +e.target.value })}
                >
                  {lanes.map((l, i) => (
                    <option value={i} key={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={tr("Kivétel a közös listából · ") + h.area}
                  onClick={() => save(rows.filter((x) => x.id !== h.id))}
                >
                  <X size={17} />
                </button>
              </div>
            )
          })}
          <div className="pair-actions">
            <button type="button" onClick={share} className="chip">
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? tr("Link másolva") : tr("Megosztási link másolása")}
            </button>
          </div>
          {link && (
            <input
              aria-label={tr("Megosztási link")}
              readOnly
              value={link}
              onFocus={(e) => e.target.select()}
            />
          )}
          <p>
            A link a közös lista pillanatképe, értékelésekkel, személyes
            jegyzetek nélkül. Bárki megnyithatja, aki megkapja. Frissítéshez
            küldjetek egymásnak új linket.{" "}
            {rows.some((v) => homes.find((h) => h.id === v.id)?.custom) &&
              "A saját demóhirdetések nem oszthatók meg."}
          </p>
        </>
      )}
    </details>
  )
}

function ConnectedBoard({ homes, ids, open }: BoardProps) {
  const tr = useCopy()
  const { data, request, error, busy } = useWorkflow<PairState>("pair")
  const [code, keep] = useState("")
  const [copied, report] = useState(false)
  const [only, filter] = useState(false)
  const [leaving, confirm] = useState(false)
  const rent = !!homes[0]?.lease
  const rows = (data?.rows ?? []).filter(
    (r) => r.id.startsWith("rent-") === rent
  )
  const favourites = rows.filter(mutual)
  const remaining = homes.filter(
    (h) => ids.includes(h.id) && !rows.some((r) => r.id === h.id)
  )
  async function send(op: string, value?: number | string, home?: string) {
    const next = await request({
      action: "pair",
      op,
      id: data?.id,
      value,
      home,
    })
    if (next?.code) {
      keep(next.code)
      report(false)
    }
    if (next && !next.id) {
      confirm(false)
      keep("")
      filter(false)
    }
  }
  return (
    <div className="connected-board">
      <p>
        {tr(
          "Csak az itt hozzáadott otthonokat, az állapotukat és a két értékelést osztjátok meg. A többi mentés és minden személyes jegyzet privát.",
          "Only homes added here, their status and both ratings are shared. Other saves and personal notes stay private."
        )}
      </p>
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className="textlink"
        disabled={busy}
        onClick={() => request()}
      >
        {tr("Frissítés", "Refresh")}
      </button>
      {!data && !error && <p role="status">{tr("Betöltés…", "Loading…")}</p>}
      {data && !data.id && (
        <div className="pair-setup">
          {(["invite", "join"] as const).map((op) => (
            <form
              key={op}
              onSubmit={(e) => {
                e.preventDefault()
                void send(
                  op,
                  String(new FormData(e.currentTarget).get("value"))
                )
              }}
            >
              <label>
                {op === "invite"
                  ? tr("Társad e-mail-címe", "Partner’s email")
                  : tr("Kapott meghívókód", "Invitation code")}
                <input
                  type={op === "invite" ? "email" : "text"}
                  required
                  maxLength={op === "invite" ? 320 : 24}
                  name="value"
                  autoComplete="off"
                />
              </label>
              <button className="chip" disabled={busy} type="submit">
                {op === "invite"
                  ? tr("Meghívókód készítése", "Create invite code")
                  : tr("Csatlakozás", "Join board")}
              </button>
            </form>
          ))}
        </div>
      )}
      {data?.id && (
        <>
          {!data.paired && (
            <div className="joint-incoming">
              {code ? (
                <>
                  <p>
                    {tr(
                      "Küldd el a kódot a társadnak. A megadott e-mail-címmel a Mentések → Közös lista alatt tud csatlakozni hét napon belül. A kód csak most látható.",
                      "Share this code with your partner. They have seven days to join with the specified email under Saved → Shared board. The code is shown only now."
                    )}
                  </p>
                  <input
                    readOnly
                    aria-label={tr("Meghívókód", "Invitation code")}
                    value={code}
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    className="chip"
                    type="button"
                    onClick={async (e) => {
                      const field = e.currentTarget
                        .previousElementSibling as HTMLInputElement
                      try {
                        await navigator.clipboard.writeText(code)
                        report(true)
                      } catch {
                        field.focus()
                        field.select()
                      }
                    }}
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied
                      ? tr("Másolva", "Copied")
                      : tr("Kód másolása", "Copy code")}
                  </button>
                </>
              ) : (
                <p>
                  {tr(
                    "Új kódhoz vond vissza a meghívót.",
                    "Revoke the invitation to create another code."
                  )}
                </p>
              )}
              <small>
                {tr("Lejárat", "Expires")} ·{" "}
                {new Date(data.expires!).toLocaleDateString()}
              </small>
            </div>
          )}
          <div className="pair-actions">
            <strong>
              {data.paired
                ? tr("Közös otthonok", "Shared homes")
                : tr("Meghívás folyamatban", "Invitation pending")}
            </strong>
            <button
              className="chip"
              aria-pressed={only}
              onClick={() => filter(!only)}
            >
              {tr("Közös kedvencek", "Mutual favourites")} · {favourites.length}
            </button>
          </div>
          <p>
            {tr(
              "Mindketten legalább négy csillagot adtatok? Az otthon közös kedvenc lesz.",
              "Homes you both rate at least four stars become mutual favourites."
            )}
          </p>
          <div className="pair-actions">
            {remaining.map((h) => (
              <button
                key={h.id}
                className="chip"
                disabled={busy}
                onClick={() => send("add", 0, h.id)}
              >
                <Plus size={14} />
                {h.area || h.city} · {homePrice(h)}
              </button>
            ))}
          </div>
          {!rows.length && !remaining.length && (
            <p>
              {tr(
                "Ments el egy otthont, majd add hozzá a közös listához.",
                "Bookmark a home first, then add it to this board."
              )}
            </p>
          )}
          {(only ? favourites : rows).map((r) => {
            const h = homes.find((x) => x.id === r.id)
            return (
              <div className="pair-home" key={r.id}>
                {h ? (
                  <button className="pair-title" onClick={() => open(h)}>
                    <Image
                      src={homePhoto(h, 0)}
                      width={64}
                      height={48}
                      unoptimized
                      alt=""
                    />
                    <span>
                      <strong>{h.area || h.city}</strong>
                      <small>{homePrice(h)}</small>
                    </span>
                  </button>
                ) : (
                  <span>{tr("Már nem elérhető", "Unavailable")}</span>
                )}
                <div>
                  <div className="vote-stars">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        disabled={busy}
                        aria-label={
                          (h?.area ?? "") + " · " + n + tr(" csillag", " stars")
                        }
                        aria-pressed={r.mine === n}
                        onClick={() => send("rate", n === r.mine ? 0 : n, r.id)}
                      >
                        <Star
                          size={18}
                          fill={n <= r.mine ? "currentColor" : "none"}
                        />
                      </button>
                    ))}
                  </div>
                  <small>
                    {tr("Társad", "Partner")} ·{" "}
                    {r.partner ? r.partner + "/5" : "–"}{" "}
                    {mutual(r) && tr(" · Közös kedvenc", " · Mutual favourite")}
                  </small>
                </div>
                <select
                  disabled={busy}
                  aria-label={tr("Közös állapot", "Shared stage")}
                  value={r.stage}
                  onChange={(e) => send("stage", +e.target.value, r.id)}
                >
                  {lanes.map((l, i) => (
                    <option key={l} value={i}>
                      {tr(l)}
                    </option>
                  ))}
                </select>
                <button
                  aria-label={tr(
                    "Eltávolítás a közös listáról",
                    "Remove from shared board"
                  )}
                  disabled={busy}
                  onClick={() => send("remove", 0, r.id)}
                >
                  <X size={16} />
                </button>
              </div>
            )
          })}
          <div className="pair-actions">
            {leaving && (
              <p>
                {tr(
                  "Mindkettőtök közös listája és értékelései törlődnek. Az egyéni mentések megmaradnak.",
                  "This clears the shared list and ratings for both of you. Personal saves stay intact."
                )}
              </p>
            )}
            <button
              className="textlink"
              disabled={busy}
              onClick={() => (leaving ? send("leave") : confirm(true))}
            >
              {leaving
                ? tr("Közös lista törlése", "Delete shared board")
                : data.paired
                  ? tr("Megosztás leállítása", "Stop sharing")
                  : tr("Meghívás visszavonása", "Revoke invitation")}
            </button>
            {leaving && (
              <button className="chip" onClick={() => confirm(false)}>
                {tr("Mégse", "Cancel")}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
