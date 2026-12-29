import { auth } from "@/lib/auth"
import { Pool } from "pg"
import { createRealtime, rawSql } from "@neon/realtime/server"
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3"

const env = process.env
const connection = new URL(env.DATABASE_URL!)
connection.searchParams.set("sslmode", "verify-full")
const db = new Pool({ connectionString: connection.href, max: 5 })
const live = createRealtime({
  secret: env.NEON_REALTIME_SECRET!,
  db: connection.pathname.slice(1),
})
// Vercel has its own AWS runtime variables. Keep Neon's storage credentials separate.
const storage = new S3Client({
  forcePathStyle: true,
  region: env.LOT_AWS_REGION ?? env.AWS_REGION,
  endpoint: env.LOT_AWS_ENDPOINT_URL_S3 ?? env.AWS_ENDPOINT_URL_S3,
  credentials: {
    accessKeyId: env.LOT_AWS_ACCESS_KEY_ID ?? env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: env.LOT_AWS_SECRET_ACCESS_KEY ?? env.AWS_SECRET_ACCESS_KEY!,
  },
})
const select =
  "SELECT owner_id, home_id, body FROM public.lot_visit_notes WHERE owner_id=$1 AND home_id=$2"

async function suggest(body: string) {
  const response = await fetch(
    env.NEON_AI_GATEWAY_BASE_URL + "/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.NEON_AI_GATEWAY_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gemma-3-12b",
        max_tokens: 150,
        messages: [
          {
            role: "system",
            content:
              "Írj egy rövid magyar kérdést a lakás bejárásához a jegyzet alapján. Csak a kérdést add meg.",
          },
          { role: "user", content: body },
        ],
      }),
    }
  )
  const result = await response.json()
  if (!response.ok)
    return Response.json(
      {
        gatewayStatus: response.status,
        error: JSON.stringify(result).includes("paid_plan_required")
          ? "paid_plan_required"
          : "gateway_error",
      },
      { status: 503 }
    )
  const question = result.choices?.[0]?.message?.content
  return question
    ? Response.json({ question })
    : new Response(null, { status: 502 })
}

export async function POST(request: Request) {
  const { data } = await auth.getSession()
  if (!data?.user) return new Response(null, { status: 401 })
  const expected = request.headers.get("x-account")
  if (expected !== null && expected !== data.user.id)
    return new Response(null, { status: 403 })
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 })
  const { home, action, body } = (await request.json().catch(() => null)) ?? {}
  if (typeof home !== "string" || !/^[-a-zA-Z0-9_]{1,100}$/.test(home))
    return new Response(null, { status: 400 })
  const owner = data.user.id
  const params = [owner, home]
  const object = {
    Bucket: "uploads",
    Key: "visits/" + owner + "/" + home + ".txt",
  }
  switch (action) {
    case "live": {
      const query = rawSql<{ body: string }>(select, params)
      return Response.json({
        url: env.NEON_REALTIME_URL,
        query: await live.seal({ query }),
      })
    }
    case "save":
      if (typeof body !== "string" || body.length > 1000)
        return new Response(null, { status: 400 })
      await db.query(
        "INSERT INTO public.lot_visit_notes(owner_id,home_id,body) VALUES($1,$2,$3) ON CONFLICT(owner_id,home_id) DO UPDATE SET body=excluded.body",
        [...params, body]
      )
      return Response.json({ saved: true })
    case "download": {
      const file = await storage
        .send(new GetObjectCommand(object))
        .catch((error) => {
          if (error.name === "NoSuchKey") return null
          throw error
        })
      if (!file?.Body) return new Response(null, { status: 404 })
      return new Response(await file.Body.transformToString(), {
        headers: {
          "Content-Disposition": "attachment; filename=" + home + ".txt",
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "private, no-store",
        },
      })
    }
    case "suggest":
    case "export": {
      const note = (await db.query(select, params)).rows[0]?.body
      if (!note) return new Response(null, { status: 404 })
      if (action === "suggest") return suggest(note)
      const url =
        "https://" +
        env.NEON_BRANCH_ID +
        "-hello" +
        env.NEON_FUNCTION_HOST_SUFFIX
      const file = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.NOTE_EXPORT_SECRET,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ home, body: note }),
      })
      if (!file.ok) return new Response(null, { status: 502 })
      await storage.send(
        new PutObjectCommand({
          ...object,
          Body: await file.text(),
          ContentType: "text/plain; charset=utf-8",
        })
      )
      return Response.json({ exported: true })
    }
    default:
      return new Response(null, { status: 400 })
  }
}
