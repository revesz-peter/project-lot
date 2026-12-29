import { homes, money, price, type Home } from "./homes"
import {
  extras,
  labels,
  matches,
  normalize,
  parse,
  type Filters,
} from "./search"
import {
  monthly,
  rank,
  readPriority,
  relax,
  verdict,
  priorities,
  type Priority,
} from "./lea"

export const guideSteps = [
  "place",
  "kind",
  "budget",
  "space",
  "features",
] as const
type Topic = (typeof guideSteps)[number] | "recover" | "ready"
export type Brief = { filters: Filters; skipped: Topic[]; priority: Priority }
export type Choice = {
  label: string
  filters?: Filters
  restart?: boolean
  skip?: boolean
  priority?: Priority
  count?: number
}
export type Prompt = {
  topic: Topic
  message: string
  insight?: string
  choices: Choice[]
  hint: string
  kind?: Home["kind"]
  pick?: Home
}
const skip = (label: string): Choice => ({ label, skip: true })
const featureKeys = Object.keys(extras) as (keyof typeof extras)[]
const describe = (h: Home) =>
  h.area + " · " + h.size + " m² · " + price(h.price)

export function promptFor(
  { filters: f, skipped, priority }: Brief,
  inventory = homes
): Prompt {
  const pool = (f: Filters) =>
    inventory.filter((h) => matches(h, f)).sort((a, b) => a.price - b.price)

  const items = pool(f)
  const n = items.length
  const best = items[0]
  function option(label: string, patch: Filters): Choice {
    const filters = { ...f, ...patch }
    return { label, filters, count: pool(filters).length }
  }
  const hint = "Írd meg, min változtatnál…"
  if (!best) {
    const alternative = relax(f, inventory)
    const choices: Choice[] = []
    let message = "Egyik hirdetés sem felel meg minden feltételnek."
    if (f.max !== undefined) {
      const next = pool({ ...f, max: undefined })[0]
      if (next) {
        message +=
          " A többi feltételt megtartva a legolcsóbb lehetőség " +
          next.area +
          " (" +
          price(next.price) +
          "). Beleférne?"
        choices.push(
          option(price(next.price) + "-ig", { max: next.price, strict: false })
        )
      }
    }
    if (alternative && (!choices.length || alternative.key !== "max")) {
      message +=
        " Ha elengedjük ezt a feltételt („" +
        alternative.label +
        "”), " +
        alternative.count +
        " találat marad."
      choices.push({
        label: alternative.label + " nélkül",
        filters: alternative.next,
      })
    }
    if (!choices.length)
      message += " Mihez ragaszkodsz? Írhatsz másik környéket vagy keretet is."
    choices.push({ label: "Kezdjük újra", filters: {}, restart: true })
    return { topic: "recover", message, hint, choices }
  }
  const last = items[n - 1]!
  const range = price(best.price) + " és " + price(last.price) + " között"
  if (!f.place && !skipped.includes("place")) {
    const areas = ["Budapest", "Buda", "Pest", "Balaton", "Érd"].filter(
      (place) => pool({ ...f, place }).length
    )
    if (areas.length)
      return {
        topic: "place",
        message: "Hol keresel otthont?",
        insight: labels(f).length
          ? n + " otthon felel meg az eddigi feltételeidnek."
          : "Válassz egy környéket, vagy írd meg, melyik városrész érdekel.",
        choices: [
          ...areas.map((place) => option(place, { place })),
          skip("Még nem tudom"),
        ],
        hint: "Például Budán, metró közelében…",
      }
  }
  const types = [...new Set(items.map((h) => h.kind))]
  if (!f.kind && !skipped.includes("kind")) {
    const offers = types.map((kind) => items.find((h) => h.kind === kind)!)
    return {
      topic: "kind",
      message: "Milyen ingatlant keresel?",
      insight:
        offers
          .map(
            (h, i) =>
              (i === 0 ? h.kind : h.kind.toLowerCase()) +
              " " +
              price(h.price) +
              "-tól"
          )
          .join(", ") + ".",
      choices: [
        ...types.map((kind) => option(kind, { kind })),
        skip("Bármelyik"),
      ],
      hint: "Például kertes házat keresek…",
    }
  }
  if (f.max === undefined && !skipped.includes("budget")) {
    // Round up actual prices so every suggested ceiling has a match.
    const caps = [
      ...new Set(
        [best, items[Math.floor(n / 2)]!, last].map(
          (h) => Math.ceil(h.price / 5) * 5
        )
      ),
    ]
    const bigger = items.find((h) => h.size > best.size && h.kind === best.kind)
    const trade = bigger
      ? " " +
        price(Math.round((bigger.price - best.price) * 10) / 10) +
        " felárért " +
        (bigger.size - best.size) +
        " m²-rel nagyobb otthont is találtam."
      : ""
    return {
      topic: "budget",
      message: "Mennyit szánnál a vásárlásra?",
      insight:
        n === 1
          ? best.area + " irányára " + price(best.price) + "."
          : n + " lehetőség van " + range + "." + trade,
      choices: [
        ...caps.map((max) =>
          option(price(max) + "-ig", { max, strict: false })
        ),
        skip("Rugalmas a keret"),
      ],
      hint: "Például 85 millióig…",
    }
  }
  const kind = f.kind ?? (types.length === 1 ? best.kind : undefined)
  if ((!f.size || !f.rooms) && !skipped.includes("space")) {
    const sizes = items.map((h) => h.size)
    const min = Math.min(...sizes),
      max = Math.max(...sizes)
    return {
      topic: "space",
      kind,
      message: "Mekkora otthonra van szükséged?",
      insight:
        min === max
          ? "A jelenlegi találat " + min + " m²-es."
          : "A találatok alapterülete " +
            min +
            " és " +
            max +
            " m² között van.",
      choices: [],
      hint: "Például 55 m², legalább 2 szoba…",
    }
  }
  if (!skipped.includes("features")) {
    const apartment = kind === "Lakás"
    const garden = kind === "Ház" || kind === "Nyaraló"
    const countBalcony = items.filter((h) => h.balcony).length
    const gardens = items.map((h) => h.gardenSize ?? 0)
    return {
      topic: "features",
      kind,
      message: apartment
        ? "Milyen legyen a lakás?"
        : garden
          ? "Mekkora kertet szeretnél?"
          : "Mi fontos még neked?",
      insight: apartment
        ? countBalcony === n
          ? "Minden találathoz tartozik erkély."
          : n + " lakásból " + countBalcony + " erkélyes."
        : garden
          ? "A legnagyobb kert " +
            Math.max(...gardens) +
            " m². A telek teljes mérete ennél nagyobb."
          : "Csak a nélkülözhetetlen feltételeket jelöld be.",
      choices: [],
      hint: apartment
        ? "Például galéria nélkül, erkéllyel…"
        : "Például 300 m²-es kerttel…",
    }
  }
  if (n === 1) {
    return {
      topic: "ready",
      message:
        "Ezt nézném meg először. " +
        describe(best) +
        ". " +
        verdict(best, f, priority),
      pick: best,
      choices: [],
      hint,
    }
  }
  const largest = [...items].sort((a, b) => b.size - a.size)[0]!
  const cheapestToRun = [...items].sort((a, b) => monthly(a) - monthly(b))[0]!
  if (
    priority === priorities[0] &&
    (largest !== best || cheapestToRun !== best)
  ) {
    const compare =
      largest !== best
        ? largest.area +
          " viszont " +
          (largest.size - best.size) +
          " m²-rel nagyobb, " +
          price(Math.round((largest.price - best.price) * 10) / 10) +
          " felárért."
        : cheapestToRun.area +
          " havi költsége " +
          money(monthly(best) - monthly(cheapestToRun)) +
          "-tal alacsonyabb."
    return {
      topic: "ready",
      message: "Mi alapján rendezzem a találatokat?",
      insight: "A legolcsóbb találat " + describe(best) + ". " + compare,
      choices: priorities.slice(1, 4).map((p) => ({ label: p, priority: p })),
      hint: "Például alacsonyabb rezsit szeretnék…",
    }
  }
  const pick = [...items].sort(
    (a, b) => rank(a, priority) - rank(b, priority)
  )[0]!
  const reason =
    priority === priorities[2]
      ? "Ennél a legalacsonyabb a havi kiadás"
      : priority === priorities[3]
        ? "Itt a legnagyobb a lakótér"
        : priority === priorities[4] && pick.metro
          ? "Innen van a legközelebb a metró"
          : "Ez a legolcsóbb találat"
  return {
    topic: "ready",
    message: reason + ". " + describe(pick) + ". " + verdict(pick, f, priority),
    choices: [],
    hint,
    pick,
  }
}

// Free replies share the main Hungarian search parser. Short replies such as
// “85” only take on a unit when the question supplies one.
export function interpret(
  text: string,
  prompt: Prompt,
  filters: Filters
): Choice | undefined {
  const s = normalize(text).trim()
  const exact = prompt.choices.find((c) => normalize(c.label) === s)
  if (exact) return exact
  if (
    /^(mindegy|nem tudom|passz|barmelyik|nincs|nem fontos|nincs mas|ennyi|nem|rugalmas|barhol)[.!]?$/.test(
      s
    )
  ) {
    if (prompt.topic !== "ready" && prompt.topic !== "recover")
      return skip(text)
  }
  if (
    prompt.topic === "recover" &&
    /^(igen|jo|rendben|belefer)[.!]?$/.test(s) &&
    !prompt.choices[0]?.restart
  )
    return prompt.choices[0]
  const patch = parse(text)
  if (
    (prompt.topic === "budget" ||
      (prompt.topic === "recover" && filters.max !== undefined)) &&
    /^\d+(\.\d+)?$/.test(s)
  )
    patch.max = Number(s)
  if (prompt.topic === "space" && /^\d+$/.test(s)) patch.size = Number(s)
  if (
    prompt.topic === "features" &&
    (prompt.kind === "Ház" || prompt.kind === "Nyaraló") &&
    /^\d+(?:\s*(?:nm|m2|m²))?$/.test(s)
  ) {
    patch.gardenSize = parseInt(s, 10)
    delete patch.size
  }
  if (patch.max !== undefined) patch.strict = !!patch.strict
  if (
    /\b(barmennyi|nincs felso hatar|nincs keret|rugalmas a keret)\b/.test(s)
  ) {
    patch.max = undefined
    patch.strict = false
  }
  for (const key of featureKeys) {
    const word = normalize(extras[key]).split(" ")[0]!
    if (
      new RegExp(
        "(nem kell|nem fontos|nem szamit) (a |az )?" +
          word +
          "|" +
          word +
          " (nem kell|nem fontos|nelkul)"
      ).test(s)
    )
      patch[key] = false
  }
  const priority = readPriority(text)
  if (!Object.keys(patch).length && !priority) return
  return { label: text, filters: { ...filters, ...patch }, priority }
}
