import { cookies } from "next/headers"
import { identity, transaction } from "@/lib/account-db"
import { deleteAccount, exportAccount, noteHomes } from "@/lib/closing-db"
import { ListingError } from "@/lib/listing-error"
import { deleteNotes } from "@/lib/note-storage"

const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  })
function failure(error: unknown) {
  if (error instanceof ListingError)
    return reply({ error: error.message }, error.status)
  if (error instanceof SyntaxError) return reply({ error: "invalid" }, 400)
  console.error(
    "Account request failed",
    error instanceof Error && "code" in error ? error.code : "unavailable"
  )
  return reply({ error: "unavailable" }, 503)
}

export async function GET(request: Request) {
  try {
    const user = await identity()
    if (!user) return reply({ error: "unauthorized" }, 401)
    if (request.headers.get("x-account") !== user.id)
      return reply({ error: "account_changed" }, 403)
    return reply(await transaction(user, (db) => exportAccount(db, user)))
  } catch (error) {
    return failure(error)
  }
}

export async function DELETE(request: Request) {
  const origin = request.headers.get("origin")
  if (
    !["https://", "http://"].some(
      (protocol) => origin === protocol + request.headers.get("host")
    ) ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({ error: "forbidden" }, 403)
  try {
    const user = await identity()
    if (!user) return reply({ error: "unauthorized" }, 401)
    // A stale tab must never delete a newly signed-in account.
    if (request.headers.get("x-account") !== user.id)
      return reply({ error: "account_changed" }, 403)
    const input = JSON.parse((await request.text()).slice(0, 1000))
    const email = input?.email
    if (typeof email !== "string" || email.trim().toLowerCase() !== user.email)
      return reply({ error: "confirm" }, 400)
    // Files first. If they cannot be removed, the account stays and can retry.
    if (await transaction(user, noteHomes)) await deleteNotes(user.id)
    await transaction(user, (db) => deleteAccount(db, user, email))
    const jar = await cookies()
    for (const { name } of jar.getAll())
      if (name.includes("neon-auth."))
        jar.set(name, "", {
          path: "/",
          maxAge: 0,
          httpOnly: true,
          sameSite: "lax",
          secure: name.startsWith("__"),
        })
    return reply({ deleted: true })
  } catch (error) {
    return failure(error)
  }
}
