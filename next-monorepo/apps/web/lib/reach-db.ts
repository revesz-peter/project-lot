import { createHash } from "node:crypto"
import type { PoolClient } from "pg"
import type { Identity } from "./account-data"
import { ListingError } from "./listing-error"
import { listingId, publicId, uuid } from "./publication"
import { matchesPlace, parse } from "./search"
import type { Offer, Report } from "./reach"

// Lets this code deploy before migration 008 is approved. The positive result is final.
let ready = false
export async function reachReady(db: PoolClient) {
  if (!ready)
    ready = (
      await db.query(
        "SELECT to_regclass('public.lot_offers') IS NOT NULL AS ok"
      )
    ).rows[0].ok
  return ready
}
async function requireReach(db: PoolClient) {
  if (!(await reachReady(db))) throw new ListingError(503, "unavailable")
}
function target(value: unknown) {
  const id = typeof value === "string" && listingId(value)
  if (!id) throw new ListingError(400, "invalid")
  return id
}

type Place = Parameters<typeof matchesPlace>[0]
// Buyers type a place in their own words. Read it with the site's search rules.
export function buyerWants(home: Place, wanted: string) {
  const county = wanted.trim().match(/^(.+?)\s+(?:vár)?megye$/i)?.[1]
  return !!matchesPlace(
    home,
    county ? county + " vármegye" : (parse(wanted).place ?? wanted.trim())
  )
}
async function places(db: PoolClient, id: string) {
  const { rows } = await db.query(
    "SELECT details->>'city' AS city,details->>'area' AS area,details->>'district' AS district FROM public.lot_listings WHERE id=$1",
    [id]
  )
  if (!rows[0]) return []
  const wanted = await db.query(
    "SELECT place FROM public.lot_buyer_places($1) AS place",
    [id]
  )
  return wanted.rows
    .map((r) => r.place as string)
    .filter((place) => buyerWants(rows[0], place))
}

export async function recordView(
  db: PoolClient,
  key: unknown,
  visitor: unknown
) {
  const id = target(key)
  if (typeof visitor !== "string" || !uuid.test(visitor))
    throw new ListingError(400, "invalid")
  if (!(await reachReady(db))) return
  // A digest per listing cannot be joined into someone's browsing history.
  const digest = createHash("sha256")
    .update(id + visitor)
    .digest("hex")
    .slice(0, 32)
  await db.query("SELECT public.lot_record_view($1,$2)", [id, digest])
}

export async function readReport(db: PoolClient, key: unknown) {
  const id = target(key)
  await requireReach(db)
  const { rows } = await db.query<{ report: Report | null }>(
    "SELECT public.lot_listing_report($1,$2) AS report",
    [id, await places(db, id)]
  )
  if (!rows[0]?.report) throw new ListingError(404, "unavailable")
  return rows[0].report
}

export type Mail = { id: string; email: string }
export type Announcement = {
  key: string
  name: string
  rooms: string
  amount: number
  rent: boolean
}
export async function sendOffers(db: PoolClient, user: Identity, key: unknown) {
  if (!user.verified) throw new ListingError(403, "verify")
  const id = target(key)
  await requireReach(db)
  const { rows } = await db.query(
    `SELECT details ? 'lease' AS rent,details->>'rooms' AS rooms,(details->>'cost')::numeric::float AS cost,
      concat_ws(' · ',details->>'city',nullif(details->>'area',''),(details->>'size')||' m²') AS name
    FROM public.lot_listings WHERE id=$1 AND owner_id=$2 AND active`,
    [id, user.id]
  )
  const listing = rows[0]
  if (!listing) throw new ListingError(404, "unavailable")
  // One send per listing at a time, so two clicks cannot email anyone twice.
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,2))", [id])
  const claimed = await db.query<Mail>(
    "SELECT offer AS id,address AS email FROM public.lot_send_offers($1,$2)",
    [id, await places(db, id)]
  )
  const announcement: Announcement = {
    key: publicId(id, listing.rent),
    name: listing.name,
    rooms: listing.rooms,
    amount: Math.round(listing.cost * (listing.rent ? 1 : 1e6)),
    rent: listing.rent,
  }
  return { mail: claimed.rows, announcement }
}
export async function releaseOffers(db: PoolClient, ids: string[]) {
  await db.query("SELECT public.lot_release_offers($1)", [ids])
}

export async function readOffers(
  db: PoolClient,
  user: Identity
): Promise<Offer[]> {
  if (!(await reachReady(db))) return []
  // An address becomes usable only after verification, which can follow consent.
  if (user.verified)
    await db.query(
      "UPDATE public.lot_intents SET contact_email=$2 WHERE owner_id=$1 AND contact_consent AND contact_email IS DISTINCT FROM $2",
      [user.id, user.email]
    )
  const { rows } = await db.query(
    `SELECT o.id,l.id AS home,l.details ? 'lease' AS rent,o.amount_huf::float AS amount,o.previous_huf::float AS previous,
      concat_ws(' · ',l.details->>'city',nullif(l.details->>'area',''),(l.details->>'size')||' m²') AS name
    FROM public.lot_offers o JOIN public.lot_listings l ON l.id=o.listing_id
    WHERE o.buyer_id=$1 AND l.active AND o.dismissed_at IS NULL ORDER BY o.created_at DESC LIMIT 50`,
    [user.id]
  )
  return rows.map(({ home, ...o }) => ({
    ...o,
    listing: publicId(home, o.rent),
  }))
}
export async function dismissOffer(
  db: PoolClient,
  user: Identity,
  id: unknown
) {
  if (typeof id !== "string" || !uuid.test(id))
    throw new ListingError(400, "invalid")
  await requireReach(db)
  await db.query(
    "UPDATE public.lot_offers SET dismissed_at=now() WHERE id=$1 AND buyer_id=$2",
    [id, user.id]
  )
  return { dismissed: true }
}
export async function stopOffers(db: PoolClient, id: string) {
  if (!uuid.test(id) || !(await reachReady(db))) return false
  return (await db.query("SELECT public.lot_stop_offers($1) AS ok", [id]))
    .rows[0].ok as boolean
}
