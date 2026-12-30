import { identity, transaction } from "@/lib/account-db"
import { ListingError } from "@/lib/listing-db"
import { recordView } from "@/lib/reach-db"

const done = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } })

// Visitors do not need an account to be counted. Owners never count themselves.
export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  if (
    !["https://", "http://"].some(
      (protocol) => origin === protocol + request.headers.get("host")
    )
  )
    return done(403)
  try {
    const body = await request.text()
    if (body.length > 300) return done(413)
    const { id, visitor } = JSON.parse(body) ?? {}
    await transaction(await identity(), (db) => recordView(db, id, visitor))
    return done(204)
  } catch (error) {
    if (error instanceof ListingError) return done(error.status)
    return done(error instanceof SyntaxError ? 400 : 503)
  }
}
