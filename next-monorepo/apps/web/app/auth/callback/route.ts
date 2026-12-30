import { identity } from "@/lib/account-db"

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams
  const next = new URLSearchParams({ account: "1" })
  if (await identity()) {
    next.set("welcome", "1")
    for (const name of ["seller", "rent", "watch", "edit","contact"]) {
      const value = query.get(name)
      if (value) next.set(name, value)
    }
  } else next.set("autherror", "1")
  return new Response(null, {
    status: 303,
    headers: { Location: "/?" + next, "Cache-Control": "no-store" },
  })
}
