import { editPair, readPair } from "@/lib/pair-db"
import { conversations, respond } from "@/lib/thread-db"
import { identity, transaction } from "@/lib/account-db"
import { mailOffers, mailReady } from "@/lib/offer-mail"
import {
  dismissOffer,
  readReport,
  releaseOffers,
  sendOffers,
} from "@/lib/reach-db"
import { block, moderate, moderation, report } from "@/lib/safety-db"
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
    const params = new URL(request.url).searchParams
    if (
      ["threads", "pair", "report", "moderation"].some((key) => params.has(key))
    ) {
      if (request.headers.get("x-account") !== user.id)
        return reply({ error: "account_changed" }, 403)
      if (params.has("report"))
        return reply(
          await transaction(user, (db) => readReport(db, params.get("report")))
        )
      if (params.has("moderation"))
        return reply(await transaction(user, moderation))
      if (params.has("pair"))
        return reply(await transaction(user, (db) => readPair(db, user)))
      return reply(await transaction(user, (db) => conversations(db, user)))
    }
    const key = params.get("inbox") ?? ""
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
    if (input.action === "pair")
      return reply(await transaction(user, (db) => editPair(db, user, input)))
    if (input.action === "respond")
      return reply(
        await transaction(user, async (db) => {
          await respond(db, user, input)
          return conversations(db, user)
        })
      )
    if (input.action === "block")
      return reply(
        await transaction(user, async (db) => {
          await block(db, input)
          return conversations(db, user)
        })
      )
    if (input.action === "report")
      return reply(await transaction(user, (db) => report(db, input)))
    if (input.action === "moderate" || input.action === "lift")
      return reply(
        await transaction(user, async (db) => {
          await moderate(db, input)
          return moderation(db)
        })
      )
    if (input.action === "dismiss")
      return reply(
        await transaction(user, (db) => dismissOffer(db, user, input.offer))
      )
    if (input.action === "offer") {
      // Commit the in-app offers first. Email is an extra delivery channel.
      const { mail, announcement } = await transaction(user, (db) =>
        sendOffers(db, user, input.id)
      )
      const failed = mailReady()
        ? await mailOffers(announcement, mail)
        : mail.map((m) => m.id)
      if (failed.length)
        await transaction(user, (db) => releaseOffers(db, failed))
      return reply({
        report: await transaction(user, (db) => readReport(db, input.id)),
        email: !mailReady() ? "off" : failed.length ? "failed" : "on",
      })
    }
    if (input.action === "enquire")
      return reply(await transaction(user, (db) => enquire(db, user, input)))
    return reply(await transaction(user, (db) => manage(db, user, input)))
  } catch (error) {
    return failure(error)
  }
}
