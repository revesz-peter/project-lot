export default async function exportNote(request: Request) {
  const secret = process.env.NOTE_EXPORT_SECRET
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return new Response(null, { status: 403 })
  const { home, body } = await request.json()
  return new Response(
    ["Bejárási jegyzet", home, new Date().toISOString(), "", body].join("\n")
  )
}
