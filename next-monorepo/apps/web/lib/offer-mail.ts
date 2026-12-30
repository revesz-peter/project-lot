import "server-only"
import { money, price } from "./homes"
import { listingUrl } from "./publication"
import type { Announcement, Mail } from "./reach-db"

const site = process.env.SITE_URL ?? "https://ingatlan1.vercel.app"
const api = process.env.EMAIL_API_URL || "https://api.resend.com"
// Off unless explicitly enabled. A key and a sender alone never send anything.
export const mailReady = () =>
  process.env.OFFER_EMAIL_ENABLED === "1" &&
  !!process.env.RESEND_API_KEY &&
  !!process.env.OFFER_EMAIL_FROM

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";")

function compose(a: Announcement, { id, email }: Mail) {
  const cost = a.rent ? money(a.amount) + "/hó" : price(a.amount / 1e6)
  const link = site + listingUrl(a.key)
  const stop = site + "/api/offers/stop?offer=" + id
  const facts = `${a.name} · ${a.rooms} szoba · ${cost}`
  const why =
    "Azért kaptad ezt a levelet, mert kérted, hogy a hirdetők elküldhessék a keresésedhez illő otthonokat. Az e-mail-címedet nem osztottuk meg a hirdetővel."
  return {
    from: process.env.OFFER_EMAIL_FROM,
    to: [email],
    subject: "A keresésedhez illik · " + a.name,
    text: `${facts}\n\n${link}\n\n${why}\nNem kérek több ajánlatot: ${stop}\n\nA home matching your search. Open the link to view it, or use the last link to stop these emails.`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1b1b1b;max-width:520px"><h1 style="font-size:20px">Ez az otthon illik a keresésedhez</h1><p>${escape(facts)}</p><p><a href="${escape(link)}" style="display:inline-block;background:#000;color:#fff;padding:12px 20px;border-radius:24px;text-decoration:none">Megnézem az otthont</a></p><p style="color:#595959;font-size:13px">${why}</p><p style="font-size:13px"><a href="${escape(stop)}" style="color:#595959">Nem kérek több ajánlatot · Stop these emails</a></p></div>`,
    headers: {
      "List-Unsubscribe": `<${stop}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  }
}

// Returns offers the provider did not accept. They stay visible in the app.
export async function mailOffers(a: Announcement, mail: Mail[]) {
  const failed: string[] = []
  for (let i = 0; i < mail.length; i += 100) {
    const batch = mail.slice(i, i + 100)
    try {
      const response = await fetch(api + "/emails/batch", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": "offers-" + batch[0]!.id + "-" + a.amount,
        },
        body: JSON.stringify(batch.map((m) => compose(a, m))),
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) throw Error(String(response.status))
    } catch (error) {
      console.error(
        "Offer email failed",
        error instanceof Error ? error.message : "unknown"
      )
      failed.push(...batch.map((m) => m.id))
    }
  }
  return failed
}
