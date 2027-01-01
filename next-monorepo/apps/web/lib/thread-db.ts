import type { PoolClient } from "pg"
import type { Identity } from "./account-data"
import { ListingError } from "./listing-error"
import { assertAllowed, safetyReady } from "./safety-db"
import { publicId, uuid } from "./publication"
import { appointment, type Thread } from "./threads"

// RLS on enquiries restricts both the inbox and each thread to its two participants.
export async function conversations(
  db: PoolClient,
  user: Identity,
  id?: string
): Promise<Thread[]> {
  const block = (await safetyReady(db))
    ? "public.lot_block_state(e.id)"
    : "NULL"
  const { rows } = await db.query(
    `
    SELECT e.id, l.id AS home, l.details ? 'lease' AS rental, l.active IS TRUE AS active, ${block} AS blocked,
      concat_ws(' · ',l.details->>'city',nullif(l.details->>'area',''),(l.details->>'size')||' m²') AS title,
      CASE WHEN e.sender_id<>$1 AND e.sender_id NOT LIKE 'deleted-%' THEN e.reply_email END AS email,
      (e.sender_id LIKE 'deleted-%' OR coalesce(r.gone,false)) AS gone,
      jsonb_build_array(jsonb_build_object('kind','reply','body',e.body,'created',e.created_at,'mine',e.sender_id=$1))
      || coalesce(r.events,'[]'::jsonb) AS messages
    FROM public.lot_enquiries e LEFT JOIN public.lot_listings l ON l.id=e.listing_id
    LEFT JOIN LATERAL (
      SELECT max(created_at) AS recent, bool_or(author LIKE 'deleted-%') AS gone, jsonb_agg(jsonb_build_object('kind',kind,'body',body,'visit',visit,
        'created',created_at,'mine',author=$1) ORDER BY seq) AS events
      FROM public.lot_replies WHERE enquiry_id=e.id
    ) r ON true
    WHERE ($2::uuid IS NULL OR e.id=$2) AND (e.sender_id=$1 OR l.owner_id=$1)
    ORDER BY coalesce(r.recent,e.created_at) DESC`,
    [user.id, id ?? null]
  )
  return rows.map(({ home, rental, blocked, gone, ...t }) => ({
    ...t,
    gone: gone || undefined,
    blocked: blocked ?? undefined,
    listing: home ? publicId(home, rental) : null,
  }))
}

export async function respond(
  db: PoolClient,
  user: Identity,
  input: Record<string, unknown>
) {
  const { thread, kind, version } = input
  if (!user.verified) throw new ListingError(403, "verify")
  if (
    typeof thread !== "string" ||
    !uuid.test(thread) ||
    typeof kind !== "string" ||
    !["reply", "propose", "confirm", "cancel", "close"].includes(kind)
  )
    throw new ListingError(400, "invalid")
  const body = typeof input.body === "string" ? input.body.trim() : ""
  if ((kind === "reply" && !body) || body.length > 700)
    throw new ListingError(400, "invalid")
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    user.id,
  ])
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,1))", [
    thread,
  ])
  await db.query("SELECT pg_advisory_xact_lock_shared(61534929)")
  const [t] = await conversations(db, user, thread)
  if (!t) throw new ListingError(404, "unavailable")
  // Either side can still cancel or close, but not send words with it.
  const ending = kind === "cancel" || kind === "close"
  if (!ending) await assertAllowed(db)
  if (t.blocked && (!ending || body)) throw new ListingError(409, "blocked")
  const state = appointment(t.messages)
  const future = state.visit && Date.parse(state.visit) > Date.now()
  if (
    version !== t.messages.length ||
    state.closed ||
    (!t.active && !ending) ||
    (kind === "confirm" && (!state.canConfirm || !future)) ||
    (kind === "cancel" && !future) ||
    ((kind === "propose" || kind === "close") && future)
  )
    throw new ListingError(409, "conflict")
  const visit =
    kind === "propose" && typeof input.visit === "string"
      ? Date.parse(input.visit)
      : NaN
  if (
    kind === "propose" &&
    !(visit > Date.now() && visit < Date.now() + 366 * 86400000)
  )
    throw new ListingError(400, "date")
  if (
    (
      await db.query(
        "SELECT 1 FROM public.lot_replies WHERE author=$1 AND created_at>now()-interval '24 hours' OFFSET 99 LIMIT 1",
        [user.id]
      )
    ).rowCount ||
    version > 100 ||
    (version === 100 && !["close", "cancel"].includes(kind)) ||
    (version >= 99 && kind === "propose")
  )
    throw new ListingError(429, "limit")
  await db.query(
    "INSERT INTO public.lot_replies(enquiry_id,seq,author,kind,body,visit) VALUES($1,$2,$3,$4,$5,$6)",
    [
      thread,
      version,
      user.id,
      kind,
      body,
      kind === "propose" ? new Date(visit) : null,
    ]
  )
  return { sent: true }
}
