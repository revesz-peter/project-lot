import { normalize, parse, withKind, type Filters } from "./search"
import { parseRent, type RentSearch } from "./rentals"

type Conditions = Filters & RentSearch
const fields: [RegExp, (keyof Conditions)[]][] = [
  [/erkely\w*/, ["balcony"]],
  [/lift\w*/, ["lift"]],
  [/garazs\w*/, ["garage"]],
  [/kert\w*/, ["garden", "gardenSize"]],
  [/metro\w*/, ["metro"]],
  [/csendes\w*|zaj\w*/, ["quiet"]],
  [/alaprajz\w*/, ["plan"]],
  [/szoba\w*/, ["rooms"]],
  [/kerulet\w*|helyszin\w*|location|district|telepules\w*/, ["place"]],
  [
    /keret\w*|arhatar\w*|budget|price limit/,
    ["min", "max", "strict", "rentMin", "rentMax", "totalMax"],
  ],
  [/kisallat\w*|pets?/, ["pets"]],
  [/butor\w*|furniture/, ["furnished"]],
  [/kaucio\w*|deposit/, ["depositMax"]],
  [/meret\w*|alapterulet\w*|size/, ["size", "maxSize"]],
]
export function refineSearch(text: string, current: Conditions, rent: boolean) {
  const q = normalize(text.trim()).replace(/[.!?]+$/, "")
  const reset =
    /^(?:osszes hirdetes|mutass mindent|szurok torlese|torolj minden szurot|clear (?:all )?filters|reset|start over|show everything)$/.test(
      q
    )
  if (reset)
    return { next: {} as Conditions, reset, removed: false, changed: true, invalid: false }
  const patch: Conditions = rent ? parseRent(text) : parse(text)
  const next: Conditions = {
    ...(!rent && patch.kind && patch.kind !== current.kind
      ? withKind(current, patch.kind)
      : current),
    ...patch,
  }
  if (patch.max !== undefined && !patch.strict) delete next.strict
  let removed = false
  for (const [term, keys] of fields) {
    const token = "(?:" + term.source + ")"
    const remove = new RegExp(
      "\\b(?:(?:torold|vedd ki|nem kell|nem fontos|remove|drop|ignore|no need for)(?: (?:a|az|the|an?))? " +
        token +
        "|" +
        token +
        " (?:nem kell|nem fontos|mindegy|nelkul is|optional|not required|doesn.t matter))\\b"
    )
    if (!remove.test(q)) continue
    for (const key of keys) {
      if (current[key] !== undefined) removed = true
      delete next[key]
      delete patch[key]
    }
  }
  if (/\b(?:barhol|anywhere)\b/.test(q)) {
    delete next.place
    removed = true
  }
  const invalid =
    (next.min ?? 0) > (next.max ?? Infinity) ||
    (next.min === next.max && !!next.strict) ||
    (next.size ?? 0) > (next.maxSize ?? Infinity) ||
    (next.rentMin ?? 0) >
      Math.min(next.rentMax ?? Infinity, next.totalMax ?? Infinity)
  return {
    next,
    removed,
    reset,
    invalid,
    changed: removed || Object.keys(patch).length > 0,
  }
}
