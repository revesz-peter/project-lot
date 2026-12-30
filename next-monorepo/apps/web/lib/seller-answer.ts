import { asking, type Ad } from "./seller"
import { normalize } from "./search"
import { money, price } from "./homes"
import {
  improvements,
  viewSeries,
  type Improvement,
  type Report,
} from "./reach"

// Lea answers sellers with fixed rules over their own listing and its counts.
// Nothing here calls a model, and a missing figure is stated as missing.
type Say = (hu: string, en: string) => string
const say =
  (english: boolean): Say =>
  (hu, en) =>
    english ? en : hu

export function groupSize(n: number | null, english = false) {
  return n === null ? (english ? "fewer than 5" : "5-nél kevesebb") : n + "+"
}
export function sellerAmount(amount: number, rent: boolean, english = false) {
  return rent
    ? money(amount) + (english ? "/month" : "/hó")
    : price(Math.round(amount / 1e5) / 10)
}

const advice: Record<Improvement, [string, string]> = {
  photos: [
    "Tölts fel legalább öt világos fotót, minden helyiségről egyet.",
    "Add at least five bright photos, one for each room.",
  ],
  plan: [
    "Tegyél fel alaprajzot. A keresők alaprajzra is szűrhetnek.",
    "Add a floor plan. Buyers can filter for homes that have one.",
  ],
  description: [
    "Írj a leírásba a fűtésről, a rezsiről, az állapotról és a környékről.",
    "Describe the heating, running costs, condition and neighbourhood.",
  ],
  features: [
    "Jelöld be a jellemzőket, például az erkélyt vagy a liftet. Ezekre is szűrnek.",
    "Tick the features, such as a balcony or lift. Buyers filter by them.",
  ],
}
export function sellerAdvice(ad: Ad, english = false) {
  return improvements(ad).map((key) => advice[key][english ? 1 : 0])
}

export function sellerIntro(
  ad: Ad,
  report: Report | null,
  english = false
): string {
  const t = say(english)
  if (!report)
    return t(
      "Közzététel után megmutatom, hányan keresnek ilyen otthont, és el is küldheted nekik a hirdetést.",
      "Once you publish, I’ll show how many people want a home like this, and you can send it to them."
    )
  const views = viewSeries(report).total
  if (report.buyers === null)
    return t(
      `Az elmúlt 30 napban ${views} látogató nézte meg a hirdetést. Egyelőre 5-nél kevesebb regisztrált kereső igényeihez illik, ezért pontos számot nem mutatok.`,
      `${views} visitors viewed the listing in 30 days. It fits fewer than 5 registered searches so far, so I don’t show an exact number.`
    )
  return t(
    `Legalább ${report.buyers} regisztrált kereső igényeihez illik ez az otthon. Az elmúlt 30 napban ${views} látogató nézte meg.`,
    `This home fits at least ${report.buyers} registered searches. ${views} visitors viewed it in the past 30 days.`
  )
}

export function sellerAnswer(
  text: string,
  ad: Ad,
  report: Report | null,
  english = false
): string {
  const t = say(english)
  const q = normalize(text)
  const rent = !!ad.lease
  if (
    /hianyzik|javit|jobb|foto|kep|leiras|jellemzo|improve|missing|photo|description|better/.test(
      q
    )
  ) {
    const tips = sellerAdvice(ad, english)
    return tips.length
      ? tips.join(" ")
      : t(
          "Van elég fotó, alaprajz, részletes leírás és bejelölt jellemző. Most a gyors válasz számít a legtöbbet.",
          "You have enough photos, a floor plan, a full description and features. Quick replies matter most now."
        )
  }
  if (!report)
    return t(
      "Ehhez előbb tedd közzé a hirdetést. Addig a fotókban, a leírásban és a jellemzőkben tudok segíteni.",
      "Publish the listing first. Until then I can help with photos, the description and features."
    )
  if (/kuld|ertesit|e-?mail|elerem|send|notify|reach|contact/.test(q))
    return t(
      `Az Elküldöm a keresőknek gombbal azok kapják meg a hirdetést, akik kérték a hozzájuk illő otthonokat (${groupSize(report.reachable)}). Nevüket és címüket csak akkor látod, ha írnak neked.`,
      `Use Send to matching people to reach everyone who asked for homes like yours (${groupSize(report.reachable, true)}). You only see who they are if they message you.`
    )
  if (
    /\bar(?:a|at|on|ert|am|ral|ban|cs\w*)?\b|iranyar|lakber|draga|olcso|keret|price|rent\b|budget|expensive|cheap|kiado/.test(
      q
    )
  ) {
    const [low, now, high] = report.prices
    if (!low || !now || !high) return sellerIntro(ad, report, english)
    if ([low, now, high].every((p) => p.buyers === null))
      return t(
        "Még kevés a kereső ahhoz, hogy az árról megbízható tanácsot adjak. Nézd meg a térképen a környék árait.",
        "There are too few matching searches for reliable price advice. Check local prices on the map."
      )
    const line = (p: typeof now) =>
      sellerAmount(p.amount, rent, english) +
      t(" áron ", ": ") +
      groupSize(p.buyers, english)
    return t(
      `${line(low)}, ${line(now)}, ${line(high)} kereső keretébe fér bele. ${low.buyers !== now.buyers ? "Egy kisebb engedménnyel többen férnének bele." : "Egy 5%-os engedmény most nem hozna érdemben több keresőt."}`,
      `Matching searches at each price. ${line(low)}, ${line(now)}, ${line(high)}. ${low.buyers !== now.buyers ? "A small reduction would bring more people in." : "A 5% reduction would not bring in noticeably more people."}`
    )
  }
  if (
    /erdeklod|irt|uzenet|megkeres|megtekint|latt|nez|ment|enquir|message|view|save|visit/.test(
      q
    )
  ) {
    const views = viewSeries(report)
    return t(
      `30 nap alatt ${views.total} látogató nézte meg (az előző 30 napban ${views.previous}). ${report.saves} mentés, ${report.enquiries} megkeresés és ${report.visits} visszaigazolt bejárás van a hirdetésen.`,
      `${views.total} visitors in 30 days (${views.previous} in the 30 days before). The listing has ${report.saves} saves, ${report.enquiries} enquiries and ${report.visits} confirmed viewings.`
    )
  }
  if (
    /hany|kik|vevo|berlo|kereso|kereslet|how many|who|buyer|tenant|demand/.test(
      q
    )
  )
    return (
      sellerIntro(ad, report, english) +
      " " +
      t(
        `A keresők közül három hónapon belül költözne: ${groupSize(report.soon)}.`,
        `Of those searches, planning to move within three months: ${groupSize(report.soon, true)}.`
      )
    )
  return t(
    `Ezt a hirdetés adataiból nem tudom megválaszolni. Kérdezz a keresőkről, a ${asking(ad)} árról, a megtekintésekről vagy arról, mit érdemes javítani.`,
    `I can’t answer that from the listing’s data. Ask about matching people, the price, views or what to improve.`
  )
}
