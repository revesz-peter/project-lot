import {
  rentAmount,
  depositAmount,
  amount,
  homes,
  money,
  perMeter,
  price,
  type Home,
} from "./homes"
import { labels, matches, normalize, parse, type Filters } from "./search"

export const priorities = [
  "Nincs kiemelt szempont",
  "Alacsonyabb ár",
  "Kisebb havi kiadás",
  "Több tér",
  "Közelebbi metró",
] as const
export type Priority = (typeof priorities)[number]
export const monthly = (h: Home) =>
  h.common + h.utilities + (h.lease ? rentAmount(h) : 0)

export function readPriority(text: string) {
  const q = normalize(text)
  if (/rezsi|havi (?:kiadas|koltseg)|fenntartas|monthly cost|utilities/.test(q))
    return priorities[2]
  if (
    /nagyobb|legnagyobb|tagas|tobb (?:hely|ter)|biggest|largest|more space/.test(
      q
    )
  )
    return priorities[3]
  if (/kozelebb.*metro|metro.*fontos|metro.*kozelebb/.test(q))
    return priorities[4]
  if (/olcso|legkedvezobb ar|alacsonyabb ar|cheap|lowest price/.test(q))
    return priorities[1]
}

export function rank(h: Home, priority: Priority) {
  switch (priority) {
    case "Alacsonyabb ár":
      return h.price
    case "Kisebb havi kiadás":
      return h.custom && !h.lease ? Infinity : monthly(h)
    case "Több tér":
      return -h.size
    case "Közelebbi metró":
      return h.metro ?? Infinity
    default:
      return 0
  }
}

export function criteria(h: Home, filters: Filters) {
  return labels(filters).map(([key, label]) => ({
    key,
    label,
    met: matches(h, { [key]: filters[key], strict: filters.strict }),
    unknown:
      (key === "metro" && !h.metro) ||
      (key === "garage" && !h.garage) ||
      (key === "lift" && h.lift === undefined),
  }))
}

function budget(h: Home, f: Filters) {
  if (f.max === undefined) return ""
  const delta = Math.round((f.max - h.price) * 1e6)
  if (!delta)
    return f.strict
      ? "Az ár pontosan a kizárt felső határ."
      : "Pontosan belefér a keretedbe."
  const value =
    Math.abs(delta) < 1e6
      ? money(Math.abs(delta))
      : price(Math.abs(delta) / 1e6)
  return delta > 0
    ? value + " maradna a keretedből."
    : "A keretedet " + value + "-tal meghaladja."
}

export function verdict(h: Home, f: Filters, priority: Priority) {
  if (h.lease)
    return (
      "A becsült havi összeg " +
      money(monthly(h)) +
      ", az első lakbér és a kaució együtt " +
      money(rentAmount(h) + depositAmount(h)) +
      "."
    )
  const checks = criteria(h, f)
  const missed = checks.filter((c) => !c.met)
  const limit = budget(h, f)
  if (missed.length) {
    const failed = missed
      .filter((c) => !c.unknown && c.key !== "max")
      .map((c) => c.label)
    const unknown = missed.filter((c) => c.unknown).map((c) => c.label)
    return [
      missed.some((c) => c.key === "max") ? limit : "",
      failed.length
        ? "Nem teljesül a következő feltétel: " + failed.join(", ") + "."
        : "",
      unknown.length
        ? "Nincs elég adat ehhez: " + unknown.join(", ") + "."
        : "",
    ]
      .filter(Boolean)
      .join(" ")
  }
  const positives = [
    f.size && h.size > f.size
      ? h.size - f.size + " m²-rel nagyobb a kért minimumnál."
      : "",
    f.rooms && h.rooms > f.rooms
      ? h.rooms - f.rooms + " plusz szobát kapsz."
      : "",
    f.gallery
      ? h.gallery
        ? "A lakás galériás."
        : "A lakásban nincs galéria."
      : "",
    f.gardenSize && h.gardenSize ? "A kert " + h.gardenSize + " m²." : "",
    f.plot && h.plot ? "A telek " + h.plot + " m²." : "",
    f.balcony && h.balcony ? "Az erkély " + h.balcony + " m²." : "",
    f.metro && h.metro ? "A metró " + h.metro + " perc séta." : "",
    f.garage && h.garage
      ? "A garázsban " + h.garage + " autónak van hely."
      : "",
  ].filter(Boolean)
  if (priority === "Kisebb havi kiadás")
    positives.unshift("A havi kiadás " + money(monthly(h)) + ".")
  if (priority === "Közelebbi metró" && !f.metro)
    positives.unshift(
      h.metro
        ? "A metró " + h.metro + " perc séta."
        : "A metró távolságát még érdemes tisztázni."
    )
  if (priority === "Több tér" && !f.size)
    positives.unshift(h.size + " m²-en " + h.rooms + " szoba vár.")

  const fact =
    h.lift === false && h.floor
      ? "A " + h.floor + ". emeletre lépcsőn jutsz fel."
      : h.metro
        ? "A metró " + h.metro + " perc séta."
        : h.plot
          ? "A telek " + h.plot + " m²."
          : "A havi kiadás " + money(monthly(h)) + "."
  return [...new Set([limit, ...positives, fact].filter(Boolean))]
    .slice(0, 2)
    .join(" ")
}

// Choose an explicit baseline before falling back to another relevant listing.
export function baseline(
  h: Home,
  options: Home[],
  saved: string[],
  recent: string[],
  f: Filters,
  priority: Priority,
  inventory = homes
) {
  const rest = inventory.filter((x) => x.id !== h.id)
  if (!rest.length) return
  const candidates = options.filter((x) =>
    rest.some((item) => item.id === x.id)
  )
  const sameType = (x: Home) => x.kind === h.kind
  const previous = recent
    .map((id) => rest.find((x) => x.id === id))
    .find((x) => x && sameType(x))
  const favorite = saved
    .map((id) => rest.find((x) => x.id === id))
    .find((x) => x && sameType(x))
  if (favorite) return { home: favorite, source: "Kedvenced" }
  if (previous) return { home: previous, source: "Korábban nézted" }
  if (candidates.length && candidates.every((x) => saved.includes(x.id)))
    return { home: candidates[0]!, source: "Kedvenced" }
  const choices = candidates.some(sameType)
    ? candidates.filter(sameType)
    : rest.filter(sameType)
  const other =
    choices.sort(
      (a, b) =>
        Number(matches(b, f)) - Number(matches(a, f)) ||
        rank(a, priority) - rank(b, priority) ||
        Math.abs(h.size - a.size) - Math.abs(h.size - b.size)
    )[0] ?? rest[0]!
  return {
    home: other,
    source: !matches(other, f)
      ? "A kereséseden kívül"
      : candidates.includes(other)
        ? "Másik találat"
        : "A kínálatból",
  }
}

function name(h: Home) {
  const adjective = h.area.toLocaleLowerCase("hu-HU") + "i"
  return (
    (/^[aáeéiíoóöőuúüű]/.test(adjective) ? "Az " : "A ") +
    adjective +
    " " +
    h.kind.toLowerCase()
  )
}

export function tradeoff(a: Home, b: Home, f: Filters, priority: Priority) {
  if (a.lease && b.lease) {
    const delta = monthly(a) - monthly(b)
    const start =
      rentAmount(a) + depositAmount(a) - rentAmount(b) - depositAmount(b)
    const gap = (n: number) =>
      n
        ? money(Math.abs(n)) + "-tal " + (n < 0 ? "kevesebb" : "több")
        : "ugyanannyi"
    return (
      (a.area || a.city) +
      " havi költsége " +
      gap(delta) +
      ", az első lakbér és a kaució együtt " +
      gap(start) +
      ", mint a másik albérletnél."
    )
  }
  const diff = Math.round((a.price - b.price) * 100) / 100
  const cost = monthly(a) - monthly(b)
  const size = a.size - b.size
  const priceText = diff
    ? amount(Math.abs(diff)) +
      " millió Ft-tal " +
      (diff > 0 ? "drágább" : "olcsóbb")
    : "ugyanannyiba kerül"
  const spaceText = size
    ? Math.abs(size) +
      " m²-rel " +
      (size > 0 ? "nagyobb" : "kisebb") +
      " a lakótér"
    : "ugyanakkora a lakótér"
  const costText =
    a.custom || b.custom
      ? "a havi kiadásokhoz még hiányzik adat"
      : cost
        ? "havonta " +
          money(Math.abs(cost)) +
          (cost > 0 ? "-tal több" : "-tal kevesebb") +
          " a kiadás"
        : "azonos a havi kiadás"
  const metro =
    a.metro && b.metro
      ? a.metro === b.metro
        ? "a metró ugyanannyira van"
        : "a metró " +
          Math.abs(a.metro - b.metro) +
          " perccel " +
          (a.metro < b.metro ? "közelebb" : "messzebb") +
          " van"
      : "a metró távolságát még érdemes tisztázni"
  const balcony =
    a.balcony && b.balcony && a.balcony !== b.balcony
      ? Math.abs(a.balcony - b.balcony) +
        " m²-rel " +
        (a.balcony > b.balcony ? "nagyobb" : "kisebb") +
        " az erkély"
      : ""
  const garden =
    a.gardenSize && b.gardenSize && a.gardenSize !== b.gardenSize
      ? Math.abs(a.gardenSize - b.gardenSize) +
        " m²-rel " +
        (a.gardenSize > b.gardenSize ? "nagyobb" : "kisebb") +
        " a kert"
      : ""
  const plot =
    a.plot && b.plot && a.plot !== b.plot
      ? Math.abs(a.plot - b.plot) +
        " m²-rel " +
        (a.plot > b.plot ? "nagyobb" : "kisebb") +
        " a telek"
      : ""
  const lift =
    a.lift !== b.lift && a.lift !== undefined && b.lift !== undefined
      ? a.lift
        ? "itt van lift"
        : "itt nincs lift"
      : ""
  const feature = f.metro
    ? metro
    : f.balcony && balcony
      ? balcony
      : f.lift && lift
        ? lift
        : (f.garden || f.gardenSize) && garden
          ? garden
          : f.plot && plot
            ? plot
            : f.size || f.rooms
              ? spaceText
              : costText
  const focus =
    priority === priorities[2]
      ? costText
      : priority === priorities[4]
        ? metro
        : priority === priorities[3]
          ? spaceText
          : feature
  const mismatch =
    matches(a, f) && !matches(b, f)
      ? f.max !== undefined && b.price > f.max
        ? b.area + " már a kereted felett van. "
        : ""
      : ""
  return mismatch + name(a) + " " + priceText + ", " + focus + "."
}

// A follow-up only proposes a new search. The buyer confirms the changed filters.
export function refine(
  text: string,
  h: Home,
  filters: Filters,
  inventory = homes
) {
  const q = normalize(text)
  if (
    !/mutass|keres|legyen|szeretnek|fontos|ragaszkodom|csak|olcsobb|nagyobbat|show|find|cheaper|larger/.test(
      q
    ) ||
    /\b(?:ne|nem|nelkul)\b/.test(q)
  )
    return
  const change = parse(text)
  if (/olcsobb|cheaper/.test(q) && !change.max && !/rezsi/.test(q)) {
    change.max = Math.min(h.price, filters.max ?? Infinity)
    change.strict = change.max === h.price || filters.strict
  }
  if (/nagyobbat|larger/.test(q) && !change.size)
    change.size = Math.max(h.size + 1, filters.size ?? 0)
  if (!labels(change).length) return
  const next = { ...filters, ...change }
  if (change.max !== undefined && !change.strict) next.strict = false
  return { next, count: inventory.filter((x) => matches(x, next)).length }
}

export function market(h: Home, inventory = homes) {
  const others = inventory.filter(
    (x) => x.kind === h.kind && !!x.lease === !!h.lease && x.id !== h.id
  )
  const local = others.filter((x) => x.district && x.district === h.district)
  const peers = local.length >= 2 ? local : others
  const avg = peers.length
    ? peers.reduce((sum, p) => sum + perMeter(p), 0) / peers.length
    : perMeter(h)
  return { peers, avg, diff: Math.round((perMeter(h) / avg - 1) * 100) }
}

// Only propose a change. Search criteria stay intact until the buyer accepts it.
export function relax(f: Filters, inventory = homes) {
  return labels(f)
    .map(([key, label]) => {
      const next = { ...f, [key]: undefined }
      if (key === "max") delete next.strict
      return {
        key,
        label,
        next,
        count: inventory.filter((x) => matches(x, next)).length,
      }
    })
    .filter((x) => x.count > 0)
    .sort(
      (a, b) =>
        Number(["place", "max"].includes(a.key)) -
          Number(["place", "max"].includes(b.key)) || b.count - a.count
    )[0]
}

// A pattern in favorites is a question, never an implicit hard filter.
export function sharedPreference(
  ids: string[],
  filters: Filters,
  inventory = homes
) {
  const saved = inventory.filter((x) => ids.includes(x.id))
  if (saved.length < 2) return
  const features = [
    ["balcony", "erkélyes"],
    ["lift", "liftes"],
    ["metro", "legfeljebb 10 perc sétára van a metrótól"],
    ["garden", "kertes"],
    ["garage", "garázsos"],
  ] as const
  for (const [key, description] of features) {
    if (filters[key] || !saved.every((x) => matches(x, { [key]: true })))
      continue
    const next = { ...filters, [key]: true }
    const pool = inventory.filter((x) => matches(x, filters))
    const count = pool.filter((x) => matches(x, next)).length
    if (count && count < pool.length)
      return {
        key,
        next,
        count,
        question:
          "Mind a " +
          saved.length +
          " kedvenced " +
          description +
          ". Legyen ez is feltétel?",
      }
  }
}

// Specific observations from the mock descriptions, paired with a question
// that the listing alone cannot answer.
const notes: Record<string, [string, string]> = {
  lagymanyos: [
    "A 7 m²-es erkély a belső kertre néz, a nappaliba délután süt be a nap. A metró 6 perc séta.",
    "A délnyugati nappali miatt rákérdeznék a nyári hőmérsékletre és az árnyékolásra.",
  ],
  budaliget: [
    "A három háló mellé külön dolgozó is jut. Két autó elfér a garázsban.",
    "A teljes havi rezsi 47 000 Ft. Kérd el külön a téli számlákat is.",
  ],
  ujlipotvaros: [
    "A háló az udvarra néz, a konyhagépek benne vannak az árban. A metró 9 perc séta.",
    "A negyedik emelet miatt megnézném a lift állapotát és a társasház felújítási terveit.",
  ],
  balatonfured: [
    "A külön vendégszoba jól jöhet, és a hirdetés szerint télen is használható a ház.",
    "A part távolságát nem írták meg. Érdemes végigsétálni az útvonalon.",
  ],
  kelenfold: [
    "A metró 5 perc séta, a két szoba külön nyílik. Az erkély reggel kap napot.",
    "Nincs lift. A második emeletre minden alkalommal lépcsőzni kell.",
  ],
  erd: [
    "A 700 m²-es telekhez kétállásos garázs tartozik, mindhárom háló az emeleten van.",
    "A budapesti bejárás idejéről nincs adat. Próbáld ki az útvonalat reggeli csúcsban.",
  ],
  belvaros: [
    "A metró 4 perc séta. A külön konyha és a saját tároló helyet hagy a lakószobában.",
    "A 35 m²-en nincs külön hálószoba, és erkélyt sem jelöltek meg.",
  ],
  sasad: [
    "A 12 m²-es erkélyre a nappaliból és a nagyobbik hálóból is kijutsz.",
    "A metró távolsága nincs megadva. A 41 500 Ft-os havi kiadásból 19 600 Ft a közös költség.",
  ],
  siofok: [
    "A három háló külön szinten van, a terasz fedett, a kertben medence is van.",
    "Nem derül ki, hogy a havi rezsiben a medence fenntartása is benne van-e.",
  ],
  budafok: [
    "Az öt szoba mellett külön gardrób is van, a nappaliból egyenesen a teraszra léphetsz.",
    "Az öt szobához egy garázshely tartozik. Ha két autótok van, kérdezz rá az utcai parkolásra.",
  ],
}

export function story(h: Home, f: Filters, priority: Priority) {
  if (h.lease)
    return {
      intro:
        "A lakbér " +
        money(rentAmount(h)) +
        ", rezsivel és közös költséggel együtt havonta kb. " +
        money(monthly(h)) +
        ".",
      strength:
        h.lease.furnished +
        " " +
        h.kind.toLowerCase() +
        ". " +
        (h.lease.pets ? "Kisállatot is hozhatsz. " : "") +
        "Költözhető " +
        h.details.available.toLowerCase() +
        ".",
      caution:
        "Az első lakbér és a kaució együtt " +
        money(rentAmount(h) + depositAmount(h)) +
        ". Legalább " +
        h.lease.months +
        " hónapra bérelhető. Kérdezz rá a felmondási időre.",
    }
  if (h.custom)
    return {
      intro:
        "Az irányár " +
        price(h.price) +
        ", négyzetméterenként " +
        money(perMeter(h)) +
        ".",
      strength:
        h.rooms +
        " szoba, " +
        h.size +
        " m². " +
        (h.features?.join(", ") ?? ""),
      caution:
        "A havi költségek nincsenek megadva. Kérj friss számlákat a hirdetőtől.",
    }
  const [strength, caution] = notes[h.id] ?? [
    h.text,
    "A havi kiadásokhoz kérj friss számlákat.",
  ]
  const { diff, peers } = market(h)
  const peerGroup = peers.every((p) => p.district && p.district === h.district)
    ? " a " + h.district + " kerületi mintában"
    : " a mintában"
  const priceInsight = !peers.length
    ? "Nincs összehasonlítható mintahirdetés."
    : diff === 0
      ? "A négyzetméterár közel van az átlaghoz" + peerGroup + "."
      : "A négyzetméterár " +
        Math.abs(diff) +
        "%-kal " +
        (diff > 0 ? "magasabb" : "alacsonyabb") +
        " az átlagnál" +
        peerGroup +
        "."
  const missed = criteria(h, f).some((c) => !c.met)
  const keyFact =
    priority === priorities[2]
      ? "A rezsi és a közös költség együtt évi " + money(12 * monthly(h)) + "."
      : priority === priorities[3]
        ? "A " + h.size + " m²-es lakótéren " + h.rooms + " szoba van."
        : priority === priorities[4] && h.metro
          ? "A metró gyalog " + h.metro + " percre van."
          : priceInsight
  const within = budget(h, f)
  const requested = [
    f.gardenSize && h.gardenSize && h.gardenSize >= f.gardenSize
      ? "A " +
        h.gardenSize +
        " m²-es kert eléri a kért " +
        f.gardenSize +
        " m²-t."
      : "",
    f.gallery && (f.gallery === "yes") === h.gallery
      ? h.gallery
        ? "Galériás lakást kerestél, ez az."
        : "Ahogy kérted, nincs galéria."
      : "",
    f.balcony && h.balcony ? "A kért erkély itt " + h.balcony + " m²-es." : "",
    f.lift && h.lift ? "A kért lift rendelkezésre áll." : "",
    f.size && h.size >= f.size
      ? "Legalább " + f.size + " m²-t kértél, itt " + h.size + " m² van."
      : "",
    f.rooms && h.rooms >= f.rooms
      ? "A " + h.rooms + " szoba megfelel az igényeidnek."
      : "",
    f.metro && h.metro && h.metro <= 10
      ? "A metró a kért 10 percen belül van, " + h.metro + " perc séta."
      : "",
    f.groundBedroom && h.groundBedroom
      ? "A kért földszinti háló is megvan."
      : "",
  ].find(Boolean)
  const intro = [
    ...new Set(
      [
        within,
        priority !== priorities[0] ? keyFact : "",
        requested,
        keyFact,
      ].filter(Boolean)
    ),
  ]
    .slice(0, requested ? 3 : 2)
    .join(" ")
  const gap = missed ? verdict(h, f, priority) : ""
  return {
    intro: gap.includes(within) && within ? keyFact : intro,
    strength,
    caution: gap || caution,
  }
}
