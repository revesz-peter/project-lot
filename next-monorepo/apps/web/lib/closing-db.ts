import type { PoolClient } from "pg"
import type { Identity } from "./account-data"
import { ListingError } from "./listing-error"
import { conversations } from "./thread-db"

// Lets this code deploy before migration 010 is approved.
async function requireClosing(db: PoolClient) {
  const { rows } = await db.query(
    "SELECT to_regclass('public.lot_closed_accounts') IS NOT NULL AS ok"
  )
  if (!rows[0].ok) throw new ListingError(503, "unavailable")
}

export async function exportAccount(db: PoolClient, user: Identity) {
  await requireClosing(db)
  const { rows } = await db.query(
    "SELECT public.lot_export_account() AS records"
  )
  return {
    ...rows[0].records,
    conversations: await conversations(db, user),
  }
}

export async function deleteAccount(
  db: PoolClient,
  user: Identity,
  confirmation: unknown
) {
  await requireClosing(db)
  if (
    typeof confirmation !== "string" ||
    confirmation.trim().toLowerCase() !== user.email
  )
    throw new ListingError(400, "confirm")
  await db.query("SELECT public.lot_delete_account()")
}

// Note exports can exist only for accounts with visit notes.
export async function noteHomes(db: PoolClient) {
  await requireClosing(db)
  const { rows } = await db.query(
    "SELECT jsonb_array_length(public.lot_export_account()->'notes') AS n"
  )
  return (rows[0].n ?? 0) > 0
}
