import {
  depositAmount,
  homePrice,
  money,
  perMeter,
  rentAmount,
  type Home,
} from "./homes"
import { normalize } from "./search"

// Published listings can lack fields present in the samples. Never infer a
// measurement, a monthly bill or a "no" from an unchecked optional feature.
export function listingFact(text: string, h: Home, english = false) {
  const q = normalize(text)
  const say = (hu: string, en: string) => (english ? en : hu)
  const unknown = say(
    "Ezt a hirdető nem adta meg. Kérdezz rá üzenetben.",
    "The listing doesn’t say. Ask the advertiser in a message."
  )
  const l = h.lease
  if (l) {
    if (/kaucio|deposit|bekoltozeshez|indulo|upfront|move.in cost/.test(q)) {
      const deposit = money(depositAmount(h)),
        upfront = money(depositAmount(h) + rentAmount(h))
      return say(
        "A kaució " + deposit + ", az első lakbérrel együtt " + upfront + ".",
        "The deposit is " +
          deposit +
          ". Including the first month’s rent, you need " +
          upfront +
          "."
      )
    }
    if (/kisallat|kutya|macska|pet|dog|cat\b/.test(q))
      return l.pets
        ? say("Kisállat hozható.", "Pets are welcome.")
        : say("Kisállat nem hozható.", "Pets are not allowed.")
    if (/butor|furniture|unfurnished/.test(q))
      return say(
        l.furnished + ".",
        l.furnished === "Bútorozatlan"
          ? "Unfurnished."
          : l.furnished === "Bútorozott"
            ? "Furnished."
            : "Partly furnished."
      )
    if (/koltoz|available|move in/.test(q))
      return say(
        "Költözhető · " + h.details.available,
        "Available " +
          (h.details.available === "Azonnal" ? "now" : h.details.available) +
          "."
      )
    if (/honap|lease length|minimum|months/.test(q))
      return say(
        "Legalább " + l.months + " hónapra bérelhető.",
        "The minimum term is " + l.months + " months."
      )
  }
  if (
    /rezsi|koltseg|havi|monthly|utilities|bills|lakber|kiado|charges/.test(q)
  ) {
    if (!l && h.custom) return unknown
    const costs = money(h.common + h.utilities + (l ? rentAmount(h) : 0))
    return say(
      "Rezsi " +
        money(h.utilities) +
        ", közös költség " +
        money(h.common) +
        ". " +
        (l ? "Lakbérrel együtt " : "") +
        "Havonta kb. " +
        costs +
        ".",
      "Utilities " +
        money(h.utilities) +
        ", common charges " +
        money(h.common) +
        ". Estimated monthly total " +
        costs +
        (l ? " including rent." : ".")
    )
  }
  if (/alaprajz|floorplan/.test(q))
    return h.floorPlan || h.layout
      ? say(
          "Az alaprajz a fotóknál nyitható meg.",
          "Open the floor plan next to the photos."
        )
      : say("Nincs feltöltött alaprajz.", "No floor plan is attached.")
  if (/szoba|alapterulet|meret|mekkora|size|how big/.test(q))
    return h.size + " m² · " + h.rooms + say(" szoba", " rooms")
  if (/negyzetmeter|ar\b|ara\b|price|per m²/.test(q))
    return homePrice(h) + " · " + money(perMeter(h)) + "/m²"
  for (const [pattern, label, en, has] of [
    [/erkely/, "Erkély", "balcony", h.balcony],
    [/lift/, "Lift", "lift", h.lift],
    [/garazs/, "Garázs", "garage", h.garage],
    [/kert/, "Kert", "garden", h.gardenSize],
    [/klima|air conditioning/, "Klíma", "air conditioning", h.details.cooling],
  ] as const) {
    if (pattern.test(q))
      return has || h.features?.includes(label)
        ? say(
            label + " szerepel a hirdetésben.",
            "Listed feature · " + en + "."
          )
        : unknown
  }
  if (/kerdez|figyel|ask|check/.test(q))
    return l
      ? say(
          "Kérdezz rá a kaució feltételeire és a rezsi elszámolására.",
          "Ask how the deposit is returned and utilities are settled."
        )
      : say(
          "Kérj friss számlákat, és kérdezz rá a tervezett felújításokra.",
          "Ask for recent bills and planned repairs."
        )
  return unknown
}
