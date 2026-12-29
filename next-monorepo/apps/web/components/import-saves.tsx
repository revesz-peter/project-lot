"use client"

import { useState } from "react"
import { guestItems, guestKey, useAccount } from "@/lib/account-store"
import { validKey, type Item } from "@/lib/account-data"
import type { BoardState } from "@/lib/board"
import { useCopy } from "./language"

// Older builds put the owner before the home ID for some keys, after it for
// others. Do not import demo sessions, membership flags or consent.
function legacy(owner: string) {
  const result: Record<string, unknown> = {}
  const workspace = owner || "guest"
  const read = (key: string) =>
    JSON.parse(localStorage.getItem("ingatlan1:" + key) ?? "null")
  try {
    for (const name of [
      "board",
      "hidden",
      "pair",
      "alerts",
      "rent-alerts",
      "profile",
      "criteria",
      "priority",
      "appointments",
      "seller-v1",
    ]) {
      const key = ["appointments", "seller-v1"].includes(name)
        ? name + ":" + workspace
        : !owner && ["criteria", "priority", "profile"].includes(name)
          ? name
          : name + ":" + owner
      const value = read(key)
      if (value !== null) result[name] = value
    }
    for (const storage of Object.keys(localStorage)) {
      if (!storage.startsWith("ingatlan1:")) continue
      const key = storage.slice("ingatlan1:".length)
      const [kind] = key.split(":")
      if (!kind) continue
      const prefix =
        kind + ":" + (kind === "seller-v1" ? workspace : owner) + ":"
      let target = ""
      if (
        ["note", "visit", "visit-extra", "layout"].includes(kind) &&
        key.endsWith(":" + owner)
      )
        target = key.slice(0, -owner.length - 1)
      if (
        ["seller-v1", "reach", "rent-request"].includes(kind) &&
        key.startsWith(prefix)
      )
        target = kind + ":" + key.slice(prefix.length)
      if (validKey(target)) result[target] = read(key)
    }
    const extra = [
      ...(!owner ? (read("favorites") ?? []) : []),
      ...(read("rent-saved:" + owner) ?? []),
    ]
    if (extra.length)
      result.board = mergeBoard(result.board as BoardState, {
        saved: extra,
        recent: [],
        steps: {},
      })
  } catch {
    /* Disabled storage or an unreadable old entry. */
  }
  return result
}
function mergeBoard(current: BoardState | undefined, incoming: BoardState) {
  return {
    saved: [...new Set([...(current?.saved ?? []), ...incoming.saved])],
    recent: [...new Set([...(current?.recent ?? []), ...incoming.recent])],
    steps: { ...incoming.steps, ...current?.steps },
  }
}
function merge(current: unknown, incoming: unknown, key: string) {
  if (current === undefined) return incoming
  if (key === "board")
    return mergeBoard(current as BoardState, incoming as BoardState)
  if (
    Array.isArray(current) &&
    Array.isArray(incoming) &&
    !key.startsWith("layout:")
  ) {
    const id = (item: { id?: string; url?: string }) =>
      item?.id ?? item?.url ?? item
    const known = new Set(current.map(id))
    return [...current, ...incoming.filter((item) => !known.has(id(item)))]
  }
  return current
}

export default function ImportSaves({ profile }: { profile: boolean }) {
  const store = useAccount()
  const user = store.user!
  const t = useCopy()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [dismissed, hide] = useState(false)
  const [sources] = useState(() => {
    const tab = guestItems()
    return {
      tab,
      older: profile ? legacy("") : {},
      account: profile && user.verified ? legacy(user.email) : {},
    }
  })
  const tab = Object.keys(sources.tab).length > 0
  const history =
    Object.keys(sources.older).length + Object.keys(sources.account).length > 0
  if (dismissed || (!tab && (!history || !profile))) return null
  async function transfer(older: boolean) {
    setBusy(true)
    setError(false)
    try {
      if (!(await store.flush())) throw Error()
      const edits = new Map<string, Item>()
      for (const source of older
        ? [sources.account, sources.older]
        : [sources.tab]) {
        for (const [key, value] of Object.entries(source)) {
          if (!validKey(key) || key === "intent") continue
          const existing = edits.get(key)?.value ?? store.values.get(key)
          const next = merge(existing, value, key)
          if (JSON.stringify(existing) !== JSON.stringify(next))
            edits.set(key, { key, value: next, revision: store.revision(key) })
        }
      }
      if (edits.size) {
        const r = await fetch("/api/account-state", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-account": user.id },
          body: JSON.stringify([...edits.values()]),
        })
        if (!r.ok) throw Error()
      }
      if (!older) sessionStorage.removeItem(guestKey)
      location.reload()
    } catch {
      setError(true)
      setBusy(false)
    }
  }
  return (
    <aside className="import-saves">
      <p>
        {tab
          ? t(
              "Áthozod a vendégként mentett adatokat erről a lapról?",
              "Bring over guest data from this tab?"
            )
          : t(
              "Korábbi mentések találhatók ebben a böngészőben.",
              "This browser has saves from an earlier version."
            )}
      </p>
      <small>
        {t(
          "Csak saját mentéseket, jegyzeteket és hirdetéseket adj hozzá. A fiókban már meglévő adatok elsőbbséget élveznek.",
          "Only import your own saves, notes and listings. Existing account data takes precedence."
        )}{" "}
        · {user.email}
      </small>
      <div>
        <button disabled={busy} onClick={() => transfer(!tab)}>
          {t("Hozzáadás a fiókhoz", "Add to account")}
        </button>
        <button disabled={busy} onClick={() => hide(true)}>
          {t("Most nem", "Not now")}
        </button>
      </div>
      {error && (
        <p role="alert">
          {t(
            "Nem sikerült importálni. Az eredeti adatok megmaradtak.",
            "Import failed. The original data is intact."
          )}
        </p>
      )}
    </aside>
  )
}
