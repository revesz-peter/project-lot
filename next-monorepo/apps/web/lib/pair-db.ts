import { createHash, randomBytes } from "node:crypto"
import type { PoolClient } from "pg"
import type { Identity } from "./account-data"
import { listingId, publicId, uuid } from "./publication"
import { ListingError } from "./listing-db"
import { homes } from "./homes"
import { rentalExamples } from "./rentals"

export type PairState = {
  id?: string
  code?: string
  paired?: boolean
  expires?: string
  rows: { id: string; stage: number; mine: number; partner: number }[]
}
const examples = new Set([...homes, ...rentalExamples].map((h) => h.id))
const digest = (email: string, code: string) =>
  createHash("sha256")
    .update(email.trim().toLowerCase() + "\n" + code)
    .digest("hex")
const conflict = () => new ListingError(409, "conflict")
export async function readPair(
  db: PoolClient,
  user: Identity
): Promise<PairState> {
  const {
    rows: [pair],
  } = await db.query(
    "SELECT id,partner IS NOT NULL AS paired,expires FROM public.lot_pairs WHERE $1 IN(host,partner)",
    [user.id]
  )
  if (!pair) return { rows: [] }
  const { rows } = await db.query(
    `SELECT h.home_id AS id,h.stage,
 coalesce(max(v.rating) FILTER (WHERE v.voter=$1),0) AS mine,
 coalesce(max(v.rating) FILTER (WHERE v.voter<>$1),0) AS partner
 FROM public.lot_pair_homes h LEFT JOIN public.lot_pair_votes v USING(pair_id,home_id)
 WHERE h.pair_id=$2 GROUP BY h.pair_id,h.home_id ORDER BY h.added DESC,h.home_id`,
    [user.id, pair.id]
  )
  return { ...pair, rows }
}
export async function editPair(
  db: PoolClient,
  user: Identity,
  input: Record<string, unknown>
): Promise<PairState> {
  if (!user.verified) throw new ListingError(403, "verify")
  const { op, id, home, value } = input
  let code: string | undefined
  if (op === "invite" || op === "join") {
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,2))", [
      user.id,
    ])
    if ((await readPair(db, user)).id) throw conflict()
    if (op === "invite") {
      if (
        typeof value !== "string" ||
        !/^\S+@\S+\.\S+$/.test(value.trim()) ||
        value.length > 320 ||
        value.trim().toLowerCase() === user.email
      )
        throw new ListingError(400, "invite")
      code = randomBytes(18).toString("base64url")
      await db.query(
        "INSERT INTO public.lot_pairs(host,invitation,expires) VALUES($1,$2,now()+interval '7 days')",
        [user.id, digest(value, code)]
      )
    } else {
      if (
        typeof value !== "string" ||
        !/^[A-Za-z0-9_-]{24}$/.test(value.trim())
      )
        throw new ListingError(400, "invite")
      const token = digest(user.email, value.trim())
      await db.query("SELECT set_config('lot.invite',$1,true)", [token])
      const result = await db.query(
        "UPDATE public.lot_pairs SET partner=$1,invitation=NULL,expires=NULL WHERE invitation=$2 AND host<>$1 AND partner IS NULL AND expires>now()",
        [user.id, token]
      )
      if (!result.rowCount) throw new ListingError(400, "invite")
    }
  } else {
    if (typeof id !== "string" || !uuid.test(id)) throw conflict()
    const pair = await db.query(
      "SELECT id FROM public.lot_pairs WHERE id=$1 AND $2 IN(host,partner) FOR UPDATE",
      [id, user.id]
    )
    if (!pair.rowCount) throw conflict()
    if (op === "leave") {
      await db.query("DELETE FROM public.lot_pairs WHERE id=$1", [id])
    } else {
      if (typeof home !== "string" || home.length > 100) throw conflict()
      const args = [id, home]
      if (op === "add") {
        if (!examples.has(home)) {
          const key = listingId(home)
          const listing =
            key &&
            (
              await db.query(
                "SELECT details ? 'lease' AS rental FROM public.lot_listings WHERE id=$1 AND active",
                [key]
              )
            ).rows[0]
          if (!key || !listing || publicId(key, listing.rental) !== home)
            throw conflict()
        }
        if ((await readPair(db, user)).rows.length >= 100)
          throw new ListingError(429, "limit")
        await db.query(
          "INSERT INTO public.lot_pair_homes(pair_id,home_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
          args
        )
      } else if (op === "remove") {
        await db.query(
          "DELETE FROM public.lot_pair_homes WHERE pair_id=$1 AND home_id=$2",
          args
        )
      } else {
        if (
          typeof value !== "number" ||
          !Number.isInteger(value) ||
          value < 0 ||
          value > 5
        )
          throw conflict()
        if (
          !(
            await db.query(
              "SELECT 1 FROM public.lot_pair_homes WHERE pair_id=$1 AND home_id=$2",
              args
            )
          ).rowCount
        )
          throw conflict()
        if (op === "stage" && value <= 2) {
          await db.query(
            "UPDATE public.lot_pair_homes SET stage=$3 WHERE pair_id=$1 AND home_id=$2",
            [...args, value]
          )
        } else if (op === "rate") {
          await db.query(
            "INSERT INTO public.lot_pair_votes(pair_id,home_id,voter,rating) VALUES($1,$2,$3,$4) ON CONFLICT(pair_id,home_id,voter) DO UPDATE SET rating=excluded.rating",
            [...args, user.id, value]
          )
        } else throw conflict()
      }
    }
  }
  return { ...(await readPair(db, user)), code }
}
