import {
  Conflict,
  InvalidData,
  identity,
  readAccount,
  writeAccount,
} from "@/lib/account-db"

const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  })
export async function GET() {
  try {
    const user = await identity()
    if (!user) return reply({ error: "unauthorized" }, 401)
    return reply({ user, items: await readAccount(user) })
  } catch {
    return reply({ error: "unavailable" }, 503)
  }
}
export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  if (
    !origin ||
    !["https://", "http://"].some(
      (protocol) => origin === protocol + request.headers.get("host")
    ) ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({ error: "forbidden" }, 403)
  try {
    const user = await identity()
    if (!user) return reply({ error: "unauthorized" }, 401)
    // A stale tab must never save into a newly signed-in account.
    if (request.headers.get("x-account") !== user.id)
      return reply({ error: "account_changed" }, 403)
    const size = 12 * 1024 * 1024
    if (Number(request.headers.get("content-length")) > size)
      return reply({ error: "too_large" }, 413)
    const raw = await request.text()
    if (raw.length > size) return reply({ error: "too_large" }, 413)
    return reply({ items: await writeAccount(user, JSON.parse(raw)) })
  } catch (e) {
    if (e instanceof Conflict) return reply({ error: "conflict" }, 409)
    if (
      e instanceof InvalidData ||
      e instanceof SyntaxError ||
      (e instanceof Error && "code" in e && /^2[23]/.test(String(e.code)))
    )
      return reply({ error: "invalid" }, 400)
    console.error(
      "Account persistence failed",
      e instanceof Error && "code" in e ? e.code : "unavailable"
    )
    return reply({ error: "unavailable" }, 503)
  }
}
