import { useCopy } from "./language"
import { useState } from "react"
import { useSearchParams } from "next/navigation"
import Image from "next/image"
import { Star, Users, Copy, Check, Plus, X } from "lucide-react"
import { useStored } from "@/lib/account-store"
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
export function SharedBoard({
  homes,
  ids,
  open,
}: {
  homes: Home[]
  ids: string[]
  open: (h: Home) => void
}) {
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
        <p>{tr("Először ments el egy otthont a könyvjelzővel.", "Bookmark a home first to add it here.")}</p>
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
