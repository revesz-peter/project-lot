import type { PoolClient } from "pg"
import { ListingError } from "./listing-error"
import { listingId, publicId, uuid } from "./publication"
import { reasons, type Moderation, type Reason } from "./safety"

// Lets this code deploy before migration 009 is approved. The positive result is final.
let ready = false
export async function safetyReady(db: PoolClient) {
  if (!ready)
    ready = (
      await db.query(
        "SELECT to_regclass('public.lot_sanctions') IS NOT NULL AS ok"
      )
    ).rows[0].ok
  return ready
}
async function requireSafety(db: PoolClient) {
  if (!(await safetyReady(db))) throw new ListingError(503, "unavailable")
}
const id = (value: unknown) => {
  if (typeof value !== "string" || !uuid.test(value))
    throw new ListingError(400, "invalid")
  return value
}

// Row security returns only the caller's own sanctions.
export async function assertAllowed(db: PoolClient, draft?: string) {
  if (!(await safetyReady(db))) return
  const { rows } = await db.query(
    `SELECT s.listing_id IS NULL AS account FROM public.lot_sanctions s
    LEFT JOIN public.lot_listings l ON l.id=s.listing_id
    WHERE s.account_id=current_setting('lot.owner_id',true) AND s.lifted_at IS NULL
      AND (s.listing_id IS NULL OR l.draft_id=$1) ORDER BY 1 DESC LIMIT 1`,
    [draft ?? null]
  )
  if (rows[0])
    throw new ListingError(403, rows[0].account ? "suspended" : "removed")
}
export async function assertReachable(db: PoolClient, listing: string) {
  if (!(await safetyReady(db))) return
  const { rows } = await db.query(
    "SELECT public.lot_listing_blocked($1) AS blocked",
    [listing]
  )
  if (rows[0].blocked) throw new ListingError(409, "blocked")
}
export async function sanctions(db: PoolClient) {
  if (!(await safetyReady(db))) return { removed: [], suspended: false }
  const { rows } = await db.query<{ listing: string | null }>(
    "SELECT listing_id AS listing FROM public.lot_sanctions WHERE account_id=current_setting('lot.owner_id',true) AND lifted_at IS NULL"
  )
  return {
    removed: rows.flatMap((r) => (r.listing ? [r.listing] : [])),
    suspended: rows.some((r) => !r.listing),
  }
}

export async function block(db: PoolClient, input: Record<string, unknown>) {
  const thread = id(input.thread)
  if (typeof input.enabled !== "boolean") throw new ListingError(400, "invalid")
  await requireSafety(db)
  // Wait for a message being sent in this conversation.
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,1))", [
    thread,
  ])
  const { rows } = await db.query("SELECT public.lot_set_block($1,$2) AS ok", [
    thread,
    input.enabled,
  ])
  if (!rows[0].ok) throw new ListingError(404, "unavailable")
}

export async function report(db: PoolClient, input: Record<string, unknown>) {
  const thread = input.thread === undefined ? null : id(input.thread)
  const listing =
    thread === null && typeof input.id === "string" ? listingId(input.id) : null
  const note = typeof input.note === "string" ? input.note.trim() : ""
  if (
    (!thread && !listing) ||
    !reasons.includes(input.reason as Reason) ||
    note.length > 500 ||
    (input.reason === "other" && !note)
  )
    throw new ListingError(400, "invalid")
  await requireSafety(db)
  await db.query(
    "SELECT pg_advisory_xact_lock(hashtextextended(current_setting('lot.owner_id',true),0))"
  )
  const { rows } = await db.query(
    "SELECT public.lot_report($1,$2,$3,$4) AS result",
    [listing, thread, input.reason, note]
  )
  const result = rows[0].result
  if (result === "limit") throw new ListingError(429, "limit")
  if (result !== "ok") throw new ListingError(404, "unavailable")
  return { reported: true }
}

export async function openReports(db: PoolClient) {
  if (!(await safetyReady(db))) return null
  const { rows } = await db.query("SELECT public.lot_open_reports()::int AS n")
  return rows[0].n as number | null
}
export async function moderation(db: PoolClient): Promise<Moderation> {
  await requireSafety(db)
  const { rows } = await db.query("SELECT public.lot_moderation() AS queue")
  const queue = rows[0].queue
  if (!queue) throw new ListingError(404, "unavailable")
  return {
    sanctions: queue.sanctions,
    reports: queue.reports.map(
      ({ home, rent, ...r }: { home: string; rent: boolean }) => ({
        ...r,
        listing: publicId(home, rent),
      })
    ),
  }
}
export async function moderate(db: PoolClient, input: Record<string, unknown>) {
  await requireSafety(db)
  const { rows } =
    input.action === "lift"
      ? await db.query("SELECT public.lot_lift($1) AS ok", [id(input.sanction)])
      : await db.query("SELECT public.lot_moderate($1,$2) AS ok", [
          id(input.report),
          String(input.decision),
        ])
  if (!rows[0].ok) throw new ListingError(409, "conflict")
}
