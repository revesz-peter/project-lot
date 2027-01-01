import type { PoolClient } from "pg"
import sharp from "sharp"
import type { Identity } from "./account-data"
import { features, furnishings, type Ad, type Lease } from "./seller"
import { districtNames, kinds, countyForTown, normalize } from "./search"
import { readOffers } from "./reach-db"
import { ListingError } from "./listing-error"
import {
  assertAllowed,
  assertReachable,
  openReports,
  sanctions,
} from "./safety-db"
import {
  listingId,
  publicId,
  uuid,
  type Catalogue,
  type Enquiry,
  type Published,
} from "./publication"

export { ListingError }
function check(
  condition: unknown,
  message = "invalid",
  status = 400
): asserts condition {
  if (!condition) throw new ListingError(status, message)
}
function integer(v: number, min: number, max: number) {
  check(Number.isSafeInteger(v) && v >= min && v <= max)
  return v
}
function text(v: string, limit: number, required = false) {
  check(typeof v === "string" && v.length <= limit && (!required || v.trim()))
  return v.trim()
}
function terms(l: Lease): Lease {
  check(furnishings.includes(l.furnished) && typeof l.pets === "boolean")
  check(
    l.available === "" ||
      (typeof l.available === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(l.available) &&
        Number.isFinite(Date.parse(l.available)) &&
        new Date(l.available).toISOString().slice(0, 10) === l.available)
  )
  return {
    furnished: l.furnished,
    pets: l.pets,
    available: l.available,
    deposit: integer(l.deposit, 0, 12),
    months: integer(l.months, 1, 120),
    common: integer(l.common, 0, 10000000),
    utilities: integer(l.utilities, 0, 10000000),
  }
}

// Re-encode our editor's uploads, dropping metadata and rejecting sample or remote URLs.
async function image(value: unknown) {
  check(
    typeof value === "string" &&
      value.length < 2000000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value),
    "photo"
  )
  try {
    const source = sharp(Buffer.from(value.slice(23), "base64"), {
      limitInputPixels: 2000000,
    })
    const meta = await source.metadata()
    check(
      meta.format === "jpeg" && meta.width >= 80 && meta.height >= 80,
      "photo"
    )
    return await source
      .rotate()
      .resize({
        width: 1080,
        height: 1080,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 82 })
      .toBuffer()
  } catch {
    throw new ListingError(400, "photo")
  }
}

// Construct a new public record explicitly. Never serialize the workspace, account or draft.
export async function prepareListing(a: Ad) {
  check(a && a.seed === undefined && !a.paused && kinds.includes(a.kind))
  check(a.seller === "Magánszemély" || a.seller === "Ingatlanközvetítő")
  check(
    Array.isArray(a.features) &&
      a.features.length <= features.length &&
      a.features.every((f) => features.includes(f))
  )
  check(
    Array.isArray(a.photos) && a.photos.length > 0 && a.photos.length <= 8,
    "photo"
  )
  const city =
    normalize(text(a.city, 70, true)) === "budapest"
      ? "Budapest"
      : a.city.trim()
  const area = text(a.area, 70)
  const district =
    city === "Budapest"
      ? (a.lease?.district ??
        a.district ??
        districtNames
          .find((n) => normalize(n) === normalize(area))
          ?.split(" ")[0])
      : undefined
  check(
    city === "Budapest"
      ? typeof district === "string" &&
          districtNames.includes(district + " kerület")
      : !!countyForTown(city),
    "location"
  )
  const cost = Number(text(a.cost, 20, true))
  if (a.lease) integer(cost, 1, 100000000)
  else integer(cost * 10, 1, 999990)
  const details = {
    city,
    area,
    district,
    kind: a.kind,
    cost: String(cost),
    rooms: String(integer(Number(text(a.rooms, 10, true)) * 2, 2, 200) / 2),
    size: String(integer(Number(text(a.size, 10, true)), 1, 99999)),
    features: [...new Set(a.features)],
    description: text(a.description, 4000, true),
    seller: a.seller,
    soon: a.soon === true,
    lease: a.lease ? { ...terms(a.lease), district } : undefined,
    photoCount: a.photos.length,
    plan: !!a.floorPlan,
  }
  const photos: Buffer[] = []
  for (const src of a.photos) photos.push(await image(src))
  if (a.floorPlan) photos[8] = await image(a.floorPlan)
  return { details, photos }
}

export async function catalogue(
  db: PoolClient,
  user: Identity | null
): Promise<Catalogue> {
  const { rows } = await db.query(
    `SELECT id,version,active,CASE WHEN owner_id=$1 THEN draft_id END draft,
    CASE WHEN active THEN details END details, details ? 'lease' AS rental
    FROM public.lot_listings WHERE active OR owner_id=$1 ORDER BY published_at DESC`,
    [user?.id ?? ""]
  )
  const data: Catalogue = { listings: [], mine: [] }
  const { removed, suspended } = user
    ? await sanctions(db)
    : { removed: [], suspended: false }
  for (const r of rows) {
    const id = publicId(r.id, r.rental)
    if (r.draft)
      data.mine.push({
        id,
        draft: r.draft,
        version: r.version,
        active: r.active,
        removed: removed.includes(r.id) || undefined,
      })
    if (!r.active) continue
    const { photoCount, plan, ...fields } = r.details
    const photo = (slot: number) =>
      "/api/listings/" + r.id + "/" + slot + "?v=" + r.version
    data.listings.push({
      ...fields,
      id,
      live: true,
      version: r.version,
      photos: Array.from({ length: photoCount }, (_, i) => photo(i)),
      floorPlan: plan ? photo(8) : undefined,
    })
  }
  if (user) {
    // No contact information or message text in the page payload.
    const { rows } = await db.query(
      `SELECT e.id, 1 + coalesce(last.seq,0) AS version
      FROM public.lot_enquiries e
      LEFT JOIN LATERAL (SELECT seq,author FROM public.lot_replies WHERE enquiry_id=e.id ORDER BY seq DESC LIMIT 1) last ON true
      WHERE coalesce(last.author,e.sender_id)<>$1`,
      [user.id]
    )
    data.incoming = Object.fromEntries(rows.map((row) => [row.id, row.version]))
    data.offers = await readOffers(db, user)
    data.suspended = suspended || undefined
    data.reports = (await openReports(db)) ?? undefined
  }
  return data
}

// One published listing for link previews. Details hold public fields only.
export async function preview(
  db: PoolClient,
  key: string
): Promise<Published | null> {
  const id = listingId(key)
  if (!id) return null
  const { rows } = await db.query(
    `SELECT version, details FROM public.lot_listings WHERE active AND id=$1`,
    [id]
  )
  const row = rows[0]
  if (!row || publicId(id, !!row.details.lease) !== key) return null
  const { photoCount, plan: _plan, ...fields } = row.details
  return {
    ...fields,
    id: key,
    live: true,
    version: row.version,
    photos: Array.from(
      { length: photoCount },
      (_, i) => "/api/listings/" + id + "/" + i + "?v=" + row.version
    ),
  }
}

export async function manage(
  db: PoolClient,
  user: Identity,
  input: Record<string, unknown>
) {
  const { action, draft, revision, version } = input
  check(
    typeof draft === "string" &&
      uuid.test(draft) &&
      Number.isSafeInteger(version)
  )
  check(action === "publish" || action === "withdraw")
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
    user.id,
  ])
  if (action === "withdraw") {
    await db.query("SELECT pg_advisory_xact_lock(61534929)")
    const result = await db.query(
      "UPDATE public.lot_listings SET active=false,version=version+1,updated_at=now() WHERE draft_id=$1 AND owner_id=$2 AND version=$3 AND active RETURNING id",
      [draft, user.id, version]
    )
    check(result.rowCount, "conflict", 409)
    await db.query(
      "DELETE FROM public.lot_listing_photos WHERE listing_id=$1",
      [result.rows[0].id]
    )
    return { active: false }
  }
  check(user.verified, "verify", 403)
  const { rows } = await db.query(
    "SELECT value->'ads' AS ads,revision FROM public.lot_account_state WHERE owner_id=$1 AND item_key='seller-v1'",
    [user.id]
  )
  check(rows[0] && revision === rows[0].revision, "conflict", 409)
  const ad = rows[0].ads.find((a: Ad) => a.id === draft)
  const { details, photos } = await prepareListing(ad)
  // Keep the client-filtered beta feed bounded until pagination ships.
  await db.query("SELECT pg_advisory_xact_lock(61534929)")
  await assertAllowed(db, draft)
  const limits = await db.query(
    `SELECT count(*)::int AS total, count(*) FILTER(WHERE owner_id=$1)::int AS own
    FROM public.lot_listings WHERE active AND NOT (owner_id=$1 AND draft_id=$2)`,
    [user.id, draft]
  )
  check(limits.rows[0].total < 200 && limits.rows[0].own < 10, "limit", 429)
  const result =
    version === 0
      ? await db.query(
          "INSERT INTO public.lot_listings(owner_id,draft_id,details) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",
          [user.id, draft, details]
        )
      : await db.query(
          `UPDATE public.lot_listings SET details=$3,active=true,version=version+1,updated_at=now()
      WHERE owner_id=$1 AND draft_id=$2 AND version=$4 AND (details ? 'lease')=$5 RETURNING id`,
          [user.id, draft, details, version, !!details.lease]
        )
  check(result.rowCount, "conflict", 409)
  const id = result.rows[0].id
  await db.query("DELETE FROM public.lot_listing_photos WHERE listing_id=$1", [
    id,
  ])
  await db.query(
    "INSERT INTO public.lot_listing_photos(listing_id,slot,jpeg) SELECT $1,(i-1)::smallint,decode(bytes,'base64') FROM unnest($2::text[]) WITH ORDINALITY AS p(bytes,i) WHERE bytes IS NOT NULL",
    [id, Array.from(photos, (p) => p?.toString("base64") ?? null)]
  )
  return { id: publicId(id, !!details.lease), active: true }
}

export async function enquire(
  db: PoolClient,
  user: Identity,
  input: Record<string, unknown>
) {
  check(user.verified, "verify", 403)
  const id = typeof input.id === "string" && listingId(input.id)
  check(id && input.shareEmail === true)
  const message = text(input.message as string, 700, true)
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
    user.id,
  ])
  await db.query("SELECT pg_advisory_xact_lock_shared(61534929)")
  const listing = await db.query(
    "SELECT 1 FROM public.lot_listings WHERE id=$1 AND owner_id<>$2 AND active AND version=$3",
    [id, user.id, integer(input.version as number, 1, 2147483647)]
  )
  check(listing.rowCount, "unavailable", 409)
  await assertAllowed(db)
  await assertReachable(db, id)
  const { rows } = await db.query(
    "SELECT count(*)::int n FROM public.lot_enquiries WHERE sender_id=$1 AND created_at>now()-interval '1 day'",
    [user.id]
  )
  check(rows[0].n < 20, "limit", 429)
  const res = await db.query(
    "INSERT INTO public.lot_enquiries(listing_id,sender_id,reply_email,body) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
    [id, user.id, user.email, message]
  )
  check(res.rowCount, "already_sent", 409)
  return { sent: true }
}
export async function inbox(db: PoolClient, user: Identity, key: string) {
  const id = listingId(key)
  check(id)
  return (
    await db.query<Enquiry>(
      `SELECT e.id,e.reply_email AS email,e.body AS message,e.created_at AS created
    FROM public.lot_enquiries e JOIN public.lot_listings l ON l.id=e.listing_id
    WHERE l.owner_id=$1 AND l.id=$2 ORDER BY e.created_at DESC`,
      [user.id, id]
    )
  ).rows
}

export async function publishedKeys(db: PoolClient) {
  const { rows } = await db.query<{
    id: string
    rental: boolean
    updated: Date
  }>(
    "SELECT id,details ? 'lease' AS rental,updated_at AS updated FROM public.lot_listings WHERE active ORDER BY published_at DESC"
  )
  return rows.map((r) => ({
    key: publicId(r.id, r.rental),
    updated: r.updated,
  }))
}
