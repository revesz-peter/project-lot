import { identity, transaction } from "@/lib/account-db"
import { ListingError, manage, enquire, inbox } from "@/lib/listing-db"

const reply = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  })
function failure(error: unknown) {
  if (error instanceof ListingError)
    return reply({ error: error.message }, error.status)
  if (error instanceof SyntaxError) return reply({ error: "invalid" }, 400)
  return reply({ error: "unavailable" }, 503)
}

export async function GET(request: Request) {
  try {
    const user = await identity()
    if (!user) return reply({ error: "unauthorized" }, 401)
    const key = new URL(request.url).searchParams.get("inbox") ?? ""
    return reply(await transaction(user, (db) => inbox(db, user, key)))
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: Request) {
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
    if (request.headers.get("x-account") !== user.id)
      return reply({ error: "account_changed" }, 403)
    if (Number(request.headers.get("content-length")) > 8192)
      return reply({ error: "invalid" }, 413)
    const body = await request.text()
    if (body.length > 8192) return reply({ error: "invalid" }, 413)
    const input = JSON.parse(body)
    if (!input || typeof input !== "object" || Array.isArray(input))
      return reply({ error: "invalid" }, 400)
    if (input.action === "enquire")
      return reply(await transaction(user, (db) => enquire(db, user, input)))
    return reply(await transaction(user, (db) => manage(db, user, input)))
  } catch (error) {
    return failure(error)
  }
}
