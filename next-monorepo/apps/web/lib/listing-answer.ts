import { listingFact } from "./lea-facts"
import { planAnswer } from "./layouts"
import { areaOf, environment } from "./neighborhood"
import {
  homePrice,
  depositAmount,
  rentAmount,
  money,
  perMeter,
  price,
  type Home,
} from "./homes"
import {
  market,
  monthly as cost,
  tradeoff,
  verdict,
  type Priority,
} from "./lea"
import { normalize, type Filters } from "./search"

export function listingAnswer(
  text: string,
  h: Home,
  other: Home | undefined,
  filters: Filters,
  priority: Priority,
  english = false
) {
  if (h.custom || english) return listingFact(text, h, english)
  const q = normalize(text)
  if (h.lease) {
    const l = h.lease
    if (/kaucio|indulo|bekoltozeshez|elso havi/.test(q))
      return (
        l.deposit +
        " havi kaució, azaz " +
        money(depositAmount(h)) +
        ". Az első lakbérrel együtt " +
        money(rentAmount(h) + depositAmount(h)) +
        "."
      )
    if (/kisallat|kutya|macska|allatbarat/.test(q))
      return l.pets ? "Kisállat hozható." : "Kisállat nem hozható."
    if (/butor/.test(q)) return l.furnished + "."
    if (/minimum|hany honap|idotartam|meddig/.test(q))
      return "Legalább " + l.months + " hónapra bérelhető."
    if (/koltoz/.test(q)) return "Költözhető · " + h.details.available + "."
    if (/kerdez|figyel/.test(q))
      return "Tisztázd a kaució visszafizetését, a felmondási időt és a közös költség tartalmát."
    if (/alaprajz/.test(q) && h.floorPlan)
      return "A feltöltött alaprajz a fotók alatt nyitható meg."
    if (/verseny|ajanlat|arvaltoz|arcsokk|hirdetik/.test(q))
      return "Erről nincs bérleti piaci adat a mintában."
    if (
      /lakber|berleti dij|havi|koltseg|rezsi|kiadas|keret|ar\b|ara\b|draga|olcso|negyzetmeter|illik|megfelel|passzol/.test(
        q
      )
    )
      return (
        homePrice(h) +
        " a lakbér (" +
        money(perMeter(h)) +
        "/m²). Rezsi " +
        money(h.utilities) +
        ", közös költség " +
        money(h.common) +
        ". Összesen kb. " +
        money(cost(h)) +
        " havonta."
      )
    if (h.custom && !/szoba|meret|alapterulet|alaprajz/.test(q))
      return "Erről nincs biztos adatom. Kérdezz rá a hirdetőnél."
  }
  const unit = perMeter(h),
    avg = h.lease ? 0 : market(h).avg,
    monthly = money(cost(h))
  const commute = h.metro
    ? "A legközelebbi metró gyalog " + h.metro + " perc a hirdető szerint."
    : "A metró távolságáról nincs adat."
  const env = environment(areaOf(h))
  const responses: [RegExp, string][] = [
    [/alaprajz|helyiseg|szobak meret|mekkora a halo|elosztas/, planAnswer(h)],
    [
      /verseny|ajanlatok/,
      "A környéken a minta szerint " +
        env.offers +
        " ajánlat jut egy ingatlanra. Erről a hirdetésről nincs ajánlati adat.",
    ],
    [
      /zaj|csend/,
      "A környék nappali kültéri zajszintje a mintában " +
        env.noise +
        " dB. A lakásban hallható zajt ellenőrizd személyesen.",
    ],
    [
      /lift/,
      h.lift === undefined
        ? "Liftről nincs adat."
        : h.lift
          ? "Igen, a házban van lift."
          : "A házban nincs lift.",
    ],
    [
      /foldszinti halo|halo\w* a foldszinten/,
      h.groundBedroom === undefined
        ? "A földszinti hálóról nincs adat."
        : h.groundBedroom
          ? "Van hálószoba a földszinten."
          : "A hálószobák az emeleten vannak.",
    ],
    [
      /galeria/,
      h.gallery === undefined
        ? "A galériáról nincs adat."
        : h.gallery
          ? "A lakás galériás."
          : "A lakásban nincs galéria.",
    ],
    [
      /erkely/,
      h.balcony
        ? "Az erkély " + h.balcony + " m², az alapterületen felül."
        : "A hirdetés nem jelöl erkélyt.",
    ],
    [
      /kozlekedes|metro/,
      commute +
        " A legközelebbi " +
        h.details.transit.toLocaleLowerCase("hu-HU") +
        "megálló " +
        h.details.stopWalk +
        " perc séta.",
    ],
    [
      /havi|koltseg|rezsi|kiadas/,
      "A rezsi " +
        money(h.utilities) +
        (h.common ? ", a közös költség " + money(h.common) : "") +
        ". Összesen " +
        monthly +
        " havonta.",
    ],
    [
      /garazs|parkol/,
      "Parkolás: " +
        h.details.parking.toLocaleLowerCase("hu-HU") +
        (h.garage ? " (" + h.garage + " beálló)" : "") +
        ".",
    ],
    [
      /futes|futen|futeni|energet|szigetel|energia/,
      "Fűtés: " +
        h.details.heating +
        ". Energetikai besorolás: " +
        h.details.energy +
        ". Hőszigetelés: " +
        h.details.insulation +
        ".",
    ],
    [
      /klima|legkondi/,
      h.details.cooling
        ? "Van légkondicionáló."
        : "A hirdetés szerint nincs légkondicionáló.",
    ],
    [
      /koltoz|birtok/,
      "Költözhető: " + h.details.available.toLocaleLowerCase("hu-HU") + ".",
    ],
    [
      /volt az ar|arvaltoz|arcsokk|engedtek|hirdetik|ar.*valtoz/,
      h.details.listedDays +
        " napja hirdetik. " +
        (h.details.originalPrice
          ? h.details.changedDays +
            " napja " +
            price(h.details.originalPrice) +
            " helyett " +
            price(h.price) +
            " az irányár."
          : "Az irányár eddig nem változott."),
    ],
    [
      /tajolas|kilatas|napfeny/,
      "Tájolás: " +
        h.details.orientation +
        ". Kilátás: " +
        h.details.view +
        ".",
    ],
    [
      /epult|epites|allapot|falazat/,
      "Építés éve: " +
        h.details.built +
        ". Építőanyag: " +
        h.details.material +
        ". Állapot: " +
        h.details.condition +
        ".",
    ],
    [
      /akadalymentes/,
      h.details.accessible
        ? "A hirdető szerint akadálymentes."
        : "A hirdetés szerint nem akadálymentes.",
    ],
    [/furdo/, "Fürdőszobák száma: " + h.details.bathrooms + "."],
    [
      /bolt|elelmiszer/,
      "A legközelebbi élelmiszerbolt " + h.details.shopWalk + " perc séta.",
    ],
    [
      /megallo|busz|villamos/,
      "A legközelebbi megálló " +
        h.details.stopWalk +
        " perc séta (" +
        h.details.transit.toLocaleLowerCase("hu-HU") +
        ").",
    ],
    [
      /telek|kert/,
      h.plot
        ? "A teljes telek " +
          h.plot +
          " m², ebből a kert " +
          h.gardenSize +
          " m²."
        : "Saját kertről nincs adat.",
    ],
    [
      /szoba|meret|alapterulet/,
      h.rooms + " szoba, " + h.size + " m²-es lakótér.",
    ],
    [
      /ar\b|ara|draga|olcso|negyzetmeter/,
      h.lease
        ? homePrice(h)
        : price(h.price) +
          " az irányár. " +
          money(unit) +
          "/m², a többi összehasonlított hirdetés átlaga " +
          money(avg) +
          "/m².",
    ],
    [
      /kerdez|figyel/,
      h.kind === "Lakás"
        ? "Érdemes rákérdezni a társasház tervezett felújításaira és arra, mit tartalmaz a közös költség."
        : "Kérdezz rá a tető és a szigetelés állapotára, valamint a téli rezsire.",
    ],
  ]

  if (!h.lease && other && /osszehas|kulonbseg|masik|melyik eri|elozo/.test(q))
    return (
      other.area +
      " és " +
      h.area +
      " összevetése. " +
      tradeoff(h, other, filters, priority)
    )
  if (!h.lease && /keret|illik|megfelel|passzol/.test(q))
    return verdict(h, filters, priority)
  return (
    responses.find(([pattern]) => pattern.test(q))?.[1] ??
    "Erről nincs biztos adatom. Kérdezz rá a hirdetőnél."
  )
}
