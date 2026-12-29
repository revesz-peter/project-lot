import { useCopy } from "./language"
import { useState } from "react"
import { ClipboardPaste, ChevronDown } from "lucide-react"
import { normalize, parse } from "@/lib/search"
import type { Ad } from "@/lib/seller"

type Props = { ad: Ad; apply: (data: Partial<Ad>) => void }
export function SellerPaste({ ad, apply }: Props) {
  const tr = useCopy()

  const [open, toggle] = useState(false)
  const [text, write] = useState("")
  const [skip, omit] = useState<string[]>([])
  const [done, confirm] = useState(false)
  const source = text.trim()
  const link = /(?:https?:\/\/|www\.|ingatlan\.com\b|zenga\.hu\b)/i.test(source)
  const normalized = normalize(source)
  const facts = parse(source)
  const district = facts.place?.endsWith("kerület") ? facts.place : undefined
  const cities = [
    "Budapest",
    "Érd",
    "Balatonfüred",
    "Siófok",
    "Pécs",
    "Győr",
    "Debrecen",
    "Szeged",
    "Sopron",
    "Miskolc",
    "Veszprém",
  ]
  const city = district
    ? "Budapest"
    : cities.find((c) =>
        new RegExp(
          "\\b" + normalize(c) + "(?:en|on|an|n|ban|ben|i|ott)?\\b"
        ).test(normalized)
      )
  const fields: Partial<Ad> = {}
  if (city) fields.city = city
  if (district) fields.area = district
  if (facts.kind) fields.kind = facts.kind
  if (facts.max && !facts.min) fields.cost = String(facts.max)
  if (facts.size && !facts.maxSize) fields.size = String(facts.size)
  if (facts.rooms) fields.rooms = String(facts.rooms)
  const names = {
    city: "Település",
    area: "Kerület",
    kind: "Típus",
    cost: "Irányár (M Ft)",
    size: "Alapterület (m²)",
    rooms: "Szobák száma",
    description: "Leírás",
  }
  const keys = Object.keys(fields) as (keyof typeof names)[]
  fields.description = source
  function save() {
    const data: Partial<Ad> = {}
    for (const k of [...keys, "description"] as (keyof typeof names)[])
      if (!skip.includes(k)) Object.assign(data, { [k]: fields[k] })
    apply(data)
    toggle(false)
    confirm(true)
  }
  return (
    <div className="seller-paste">
      <button
        type="button"
        className="inline"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <ClipboardPaste />
        {tr("Kitöltés saját szövegből")}
        <ChevronDown />
      </button>
      {!open && done && (
        <p role="status">
          A kijelölt adatokat beillesztettük. Ellenőrizd a mezőket a folytatás
          előtt.
        </p>
      )}
      {open && (
        <>
          <label>
            {tr("Saját hirdetésszöveg")}
            <textarea
              rows={3}
              maxLength={4000}
              value={text}
              placeholder="Budapest XI. kerület, 62 m²-es, 3 szobás lakás, 104,9 millió Ft"
              onChange={(e) => {
                write(e.target.value)
                omit([])
                confirm(false)
              }}
            />
          </label>
          {link ? (
            <p role="alert">
              Linket nem nyitunk meg. Illeszd be a saját szövegedet a webcím
              nélkül, a fotókat a következő lépésben adhatod hozzá.
            </p>
          ) : source ? (
            <>
              <p>
                Csak a kijelölt mezőket írjuk felül. Ellenőrizd a felismert
                értékeket.
              </p>
              <div>
                {([...keys, "description"] as (keyof typeof names)[]).map(
                  (k) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={!skip.includes(k)}
                        onChange={() =>
                          omit(
                            skip.includes(k)
                              ? skip.filter((x) => x !== k)
                              : [...skip, k]
                          )
                        }
                      />
                      {names[k]} ·{" "}
                      {k === "description"
                        ? source.length + tr(" karakter")
                        : fields[k]}
                      {ad[k] && ad[k] !== fields[k] && k !== "description"
                        ? " (most " + ad[k] + ")"
                        : ""}
                    </label>
                  )
                )}
              </div>
              <button
                className="chip"
                type="button"
                onClick={save}
                disabled={skip.length === keys.length + 1}
              >
                {tr("Kijelölt adatok átvétele")}
              </button>
            </>
          ) : (
            <p>
              A saját leírásodból indulunk ki. Külső oldalról nem töltünk le
              adatokat.
            </p>
          )}
        </>
      )}
    </div>
  )
}
