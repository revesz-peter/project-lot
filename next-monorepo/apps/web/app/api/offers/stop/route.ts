import { transaction } from "@/lib/account-db"
import { stopOffers } from "@/lib/reach-db"
import { uuid } from "@/lib/publication"

function page(content: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="hu"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>ingatlan1</title><style>body{font:16px/1.5 system-ui;max-width:32rem;margin:12vh auto;padding:0 24px;color:#1b1b1b}button{font:inherit;background:#000;color:#fff;border:0;border-radius:24px;padding:12px 22px}a{color:#5b3fc4}</style>${content}<p><a href="/">ingatlan1</a></p></html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    }
  )
}
const key = (request: Request) =>
  new URL(request.url).searchParams.get("offer") ?? ""

// Mail scanners open links, so only the button or a one-click POST changes consent.
export function GET(request: Request) {
  if (!uuid.test(key(request)))
    return page("<h1>Érvénytelen hivatkozás</h1><p>Invalid link.</p>", 400)
  return page(
    `<h1>Nem kérsz több ajánlatot?</h1><p>A hirdetők nem küldenek több otthont. A mentéseid és a figyelőid megmaradnak.</p><p lang="en">Stop receiving homes from advertisers. Your saved homes and alerts stay.</p><form method="post"><button>Leiratkozom · Stop</button></form>`
  )
}
export async function POST(request: Request) {
  try {
    const ok = await transaction(null, (db) => stopOffers(db, key(request)))
    return ok
      ? page(
          '<h1>Leiratkoztál</h1><p>Nem küldünk több ajánlatot. A profilodban bármikor újra kérheted.</p><p lang="en">You will not receive more homes from advertisers.</p>'
        )
      : page("<h1>Érvénytelen hivatkozás</h1><p>Invalid link.</p>", 404)
  } catch {
    return page(
      "<h1>Most nem sikerült</h1><p>Próbáld újra később. Please try again later.</p>",
      503
    )
  }
}
