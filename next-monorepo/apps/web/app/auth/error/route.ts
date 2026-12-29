export function GET() {
  return new Response(null, {
    status: 303,
    headers: {
      Location: "/?account=1&autherror=1",
      "Cache-Control": "no-store",
    },
  })
}
