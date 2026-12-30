import "server-only"
import { cache } from "react"
import { cookies } from "next/headers"
import { Pool, type PoolClient } from "pg"
import { auth } from "@/lib/auth"
import { reachReady } from "./reach-db"
import { validKey, type Identity, type Item } from "./account-data"

const url = new URL(process.env.DATABASE_URL!)
url.searchParams.set("sslmode", "verify-full")
const pool = new Pool({
  connectionString: url.href,
  max: 5,
  connectionTimeoutMillis: 10000,
})
pool.on("error", () => console.error("Neon account connection lost"))

export const identity = cache(
  async function identity(): Promise<Identity | null> {
    // Public pages should not depend on Auth availability for anonymous visitors.
    // Only the SDK may turn a cookie into an authenticated identity.
    const jar = await cookies()
    if (!jar.getAll().some(({ name }) => name.includes("neon-auth.")))
      return null
    const { data, error } = await auth.getSession()
    if (error && error.status !== 401) throw new Error("Auth unavailable")
    const u = data?.user
    return u
      ? {
          id: u.id,
          email: u.email.toLowerCase(),
          name: u.name,
          verified: u.emailVerified,
        }
      : null
  }
)

export async function transaction<T>(
  user: Identity | null,
  run: (db: PoolClient) => Promise<T>
) {
  const db = await pool.connect()
  try {
    await db.query("BEGIN")
    await db.query("SET LOCAL ROLE lot_account_app")
    await db.query("SELECT set_config('lot.owner_id',$1,true)", [
      user?.id ?? "",
    ])
    const result = await run(db)
    await db.query("COMMIT")
    return result
  } catch (error) {
    await db.query("ROLLBACK")
    throw error
  } finally {
    db.release()
  }
}
export async function readAccount(user: Identity) {
  return transaction(
    user,
    async (db) =>
      (
        await db.query<Item>(
          "SELECT item_key AS key,value,revision FROM public.lot_account_state WHERE owner_id=$1",
          [user.id]
        )
      ).rows
  )
}

export class Conflict extends Error {}
export class InvalidData extends Error {}
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value)
const homeId = (value: unknown) =>
  typeof value === "string" && /^[-a-zA-Z0-9_]{1,100}$/.test(value)
const descriptions = ["Mentve", "Egyeztetés", "Bejárás"]
const stages = ["saved", "contact", "visit"]
function validate(item: Item) {
  if (
    !object(item) ||
    typeof item.key !== "string" ||
    !validKey(item.key) ||
    !Number.isSafeInteger(item.revision) ||
    item.revision < 0 ||
    item.value === undefined
  )
    throw new InvalidData()
  const { key, value: v } = item
  if (/^(buy|sale)-prep:/.test(key)) {
    if (
      !object(v) ||
      Object.keys(v).length !== 4 ||
      !["amount", "payment", "handover", "conditions"].every(
        (k) => typeof v[k] === "string" && v[k].length <= 300
      )
    )
      throw new InvalidData()
    return
  }
  const valid =
    key === "intent"
      ? object(v) &&
        typeof v.name === "string" &&
        !!v.name.trim() &&
        v.name.length <= 70 &&
        typeof v.place === "string" &&
        typeof v.kind === "string" &&
        typeof v.time === "string" &&
        typeof v.intent === "string" &&
        typeof v.consent === "boolean" &&
        (v.contact === undefined || typeof v.contact === "boolean") &&
        (v.budget === null || (typeof v.budget === "number" && v.budget > 0)) &&
        (v.rooms === null || typeof v.rooms === "number")
      : key === "board"
        ? object(v) &&
          Array.isArray(v.saved) &&
          v.saved.every(homeId) &&
          Array.isArray(v.recent) &&
          v.recent.every(homeId) &&
          object(v.steps) &&
          Object.values(v.steps).every((stage) =>
            descriptions.includes(String(stage))
          ) &&
          new Set(v.saved).size === v.saved.length
        : key === "pair"
          ? Array.isArray(v) &&
            v.every(
              (r) =>
                object(r) &&
                homeId(r.id) &&
                [0, 1, 2].includes(Number(r.stage)) &&
                [r.mine, r.partner].every(
                  (n) => Number.isInteger(n) && Number(n) >= 0 && Number(n) <= 5
                )
            )
          : key === "seller-v1"
            ? object(v) &&
              Array.isArray(v.ads) &&
              v.ads.length > 0 &&
              v.ads.every(
                (a) =>
                  object(a) &&
                  homeId(a.id) &&
                  Array.isArray(a.photos) &&
                  Array.isArray(a.features)
              ) &&
              object(v.office) &&
              Number.isInteger(v.office.plan) &&
              Number(v.office.plan) >= 0 &&
              Number(v.office.plan) <= 5
            : key === "profile"
              ? object(v) && typeof v.name === "string" && object(v.filters)
              : /^(hidden|alerts|rent-alerts|appointments|layout:|visit:|visit-extra:)/.test(
                    key
                  )
                ? Array.isArray(v)
                : /^(note:|rent-request:|priority$)/.test(key)
                  ? typeof v === "string"
                  : key === "lea-width"
                    ? typeof v === "number" || v === null
                    : object(v) || (key.startsWith("reach:") && v === null)
  if (!valid) throw new InvalidData()
}

// The snapshot retains UI-specific fields and ordering. The relational tables
// stay queryable for demand, saved homes and ratings in the same transaction.
async function project(db: PoolClient, user: Identity, items: Item[]) {
  const { id } = user
  const changed = (key: string) => items.find((i) => i.key === key)?.value
  const intent = changed("intent")
  if (object(intent)) {
    const budget =
      intent.budget === null
        ? null
        : Math.round(
            Number(intent.budget) *
              (["buy", "sell"].includes(String(intent.intent)) ? 1e6 : 1)
          )
    // Clear the buyer-only choice first, in case the account now sells or lets.
    const reach = await reachReady(db)
    if (reach)
      await db.query(
        "UPDATE public.lot_intents SET contact_consent=false,contact_email=NULL WHERE owner_id=$1 AND contact_consent",
        [id]
      )
    await db.query(
      `INSERT INTO public.lot_intents (owner_id,intent,place,kind,budget_huf,rooms,timeline,demand_consent) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
   ON CONFLICT(owner_id) DO UPDATE SET intent=excluded.intent,place=excluded.place,kind=excluded.kind,budget_huf=excluded.budget_huf,rooms=excluded.rooms,timeline=excluded.timeline,demand_consent=excluded.demand_consent`,
      [
        id,
        intent.intent,
        intent.place,
        intent.kind,
        budget,
        intent.rooms,
        intent.time,
        intent.consent,
      ]
    )
    if (reach) {
      const contact =
        intent.contact === true &&
        ["buy", "rent"].includes(String(intent.intent))
      await db.query(
        "UPDATE public.lot_intents SET contact_consent=$2,contact_email=$3 WHERE owner_id=$1",
        [id, contact, contact && user.verified ? user.email : null]
      )
    }
  }
  const seller = changed("seller-v1")
  if (!changed("board") && !changed("pair") && !seller) return
  const { rows } = await db.query(
    "SELECT item_key,value FROM public.lot_account_state WHERE owner_id=$1 AND item_key IN ('seller-v1','board','pair')",
    [id]
  )
  const data = Object.fromEntries(rows.map((r) => [r.item_key, r.value]))
  const rented = new Set(
    data["seller-v1"]?.ads
      .filter((a: { lease?: unknown }) => a.lease)
      .map((a: { id: string }) => a.id)
  )
  const deal = (home: string) =>
    home.startsWith("rent-") || rented.has(home) ? "rent" : "sale"
  if (data.board && (changed("board") || seller)) {
    const entries = data.board.saved.map((home: string) => ({
      home,
      deal: deal(home),
      stage: stages[descriptions.indexOf(data.board.steps[home])] ?? "saved",
    }))
    await db.query(
      "DELETE FROM public.lot_saved_homes WHERE owner_id=$1 AND NOT(home_id=ANY($2::text[]))",
      [id, data.board.saved]
    )
    await db.query(
      `DELETE FROM public.lot_saved_homes s USING jsonb_to_recordset($2::jsonb) AS x(home text,deal text)
   WHERE s.owner_id=$1 AND s.home_id=x.home AND s.deal_type<>x.deal`,
      [id, JSON.stringify(entries)]
    )
    await db.query(
      `INSERT INTO public.lot_saved_homes(owner_id,home_id,deal_type,stage)
   SELECT $1,home,deal,stage FROM jsonb_to_recordset($2::jsonb) AS x(home text,deal text,stage text)
   ON CONFLICT(owner_id,deal_type,home_id) DO UPDATE SET stage=excluded.stage`,
      [id, JSON.stringify(entries)]
    )
  }
  if (data.pair && (changed("pair") || seller)) {
    const entries = data.pair.map(
      (r: { id: string; stage: number; mine: number; partner: number }) => ({
        home: r.id,
        deal: deal(r.id),
        stage: stages[r.stage],
        mine: r.mine || null,
        partner: r.partner || null,
      })
    )
    await db.query("DELETE FROM public.lot_joint_homes WHERE owner_id=$1", [id])
    await db.query(
      `INSERT INTO public.lot_joint_homes(owner_id,home_id,deal_type,stage,my_rating,partner_rating)
   SELECT $1,home,deal,stage,mine,partner FROM jsonb_to_recordset($2::jsonb) AS x(home text,deal text,stage text,mine smallint,partner smallint)`,
      [id, JSON.stringify(entries)]
    )
  }
}
export async function writeAccount(user: Identity, items: Item[]) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 512)
    throw new InvalidData()
  items.forEach(validate)
  if (new Set(items.map((i) => i.key)).size !== items.length)
    throw new InvalidData()
  return transaction(user, async (db) => {
    // Serialise this owner's batches, including writes to a missing first row.
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      user.id,
    ])
    const { rows } = await db.query(
      `WITH changes AS (SELECT * FROM jsonb_to_recordset($2::jsonb) AS c(key text,value jsonb,revision integer))
   INSERT INTO public.lot_account_state AS s (owner_id,item_key,value,revision)
   SELECT $1,c.key,COALESCE(c.value,'null'::jsonb),1 FROM changes c WHERE c.revision=0 OR EXISTS
     (SELECT 1 FROM public.lot_account_state old WHERE old.owner_id=$1 AND old.item_key=c.key)
   ON CONFLICT(owner_id,item_key) DO UPDATE SET value=excluded.value,revision=s.revision+1,updated_at=now()
   WHERE s.owner_id=$1 AND (s.revision=(SELECT c.revision FROM changes c WHERE c.key=s.item_key) OR s.value=excluded.value)
   RETURNING item_key AS key,revision`,
      [user.id, JSON.stringify(items)]
    )
    if (rows.length !== items.length) throw new Conflict()
    await project(db, user, items)
    return rows
  })
}
