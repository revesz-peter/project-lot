import { useCopy } from "./language"
import { LeaseFields, RentCosts, DealSwitch } from "./lease"
import { defaultLease } from "@/lib/rentals"
import { asking } from "@/lib/seller"
import { homes } from "@/lib/homes"
import { DemandPreview } from "./demand-preview"
import { SellerPaste } from "./seller-paste"
import { useState } from "react"
import Image from "next/image"
import { LeaPause, TileStatus } from "./tile-field"
import {
  ArrowRight,
  ArrowLeft,
  Check,
  ImagePlus,
  Sparkles,
  X,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { photo } from "@/lib/homes"
import { districtNames, kinds } from "@/lib/search"
import { features, title, description, type Ad } from "@/lib/seller"

export function Thumb({ ad }: { ad: Ad }) {
  return ad.photos[0] ? (
    <Image unoptimized width={80} height={60} alt="" src={ad.photos[0]} />
  ) : (
    <ImagePlus />
  )
}

async function localPhoto(file: File) {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement("canvas")
  const scale = Math.min(1, 1080 / Math.max(bitmap.width, bitmap.height))
  canvas.width = bitmap.width * scale
  canvas.height = bitmap.height * scale
  const context = canvas.getContext("2d")!
  context.fillStyle = "white"
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL("image/jpeg", 0.76)
}

export function SellerEditor({
  initial,
  save,
  saveDraft,
  cancel,
}: {
  initial: Ad
  save: (ad: Ad) => void
  saveDraft: (ad: Ad) => void
  cancel: () => void
}) {
  const tr = useCopy()

  const [ad, update] = useState(initial)
  const [prior, setPrior] = useState<Pick<Ad, "cost" | "lease" | "baseline">>()
  const [step, choose] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, warn] = useState("")
  const [tryText, preview] = useState<number>()
  const [cover, show] = useState(0)
  const [optimized, optimize] = useState(false)
  const change = (fields: Partial<Ad>) => update({ ...ad, ...fields })
  function move(i: number) {
    choose(i)
    window.scrollTo(0, 0)
  }
  function toggle(list: string[], v: string) {
    return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
  }
  const steps = ["Alapadatok", "Fotók és leírás", "Előnézet"]
  return (
    <form
      className="sales-form sales-flow"
      onSubmit={(e) => {
        e.preventDefault()
        if (step < 2) move(step + 1)
        else save(ad)
      }}
    >
      <div className="sales-steps">
        {steps.map((s, i) => (
          <button
            type="button"
            disabled={i >= step}
            aria-current={i === step ? "step" : undefined}
            onClick={() => move(i)}
            key={s}
          >
            {i + 1}. {tr(s)}
          </button>
        ))}
      </div>
      {step === 0 ? (
        <section className="sales-panel sales-flow">
          <h2>{tr("Milyen ingatlant kínálsz?")}</h2>
          <DealSwitch
            rent={!!ad.lease}
            change={(rent) => {
              setPrior({
                cost: ad.cost,
                lease: ad.lease,
                baseline: ad.baseline,
              })
              const h = homes[ad.seed ?? -1]
              change(
                prior ?? {
                  cost: "",
                  baseline: undefined,
                  lease: rent
                    ? {
                        ...defaultLease,
                        common: h?.common ?? 0,
                        utilities: h?.utilities ?? 0,
                        district: h?.district,
                      }
                    : undefined,
                }
              )
            }}
          />
          {!ad.lease && <SellerPaste ad={ad} apply={change} />}
          <div className="pills">
            {kinds.map((k) => (
              <button
                type="button"
                key={k}
                className="chip"
                aria-pressed={ad.kind === k}
                onClick={() => change({ kind: k })}
              >
                {tr(k)}
              </button>
            ))}
          </div>
          <div className="sales-pair">
            <label>
              {tr("Település")}
              <input
                required
                pattern=".*\S.*"
                maxLength={70}
                value={ad.city}
                placeholder="Budapest"
                onChange={(e) =>
                  change({
                    city: e.target.value,
                    district: undefined,
                    lease: ad.lease
                      ? { ...ad.lease, district: undefined }
                      : undefined,
                  })
                }
              />
            </label>
            <label>
              {tr("Városrész vagy kerület")}
              <input
                maxLength={70}
                placeholder={tr("XI. kerület", "District XI")}
                value={ad.area}
                onChange={(e) => change({ area: e.target.value })}
              />
            </label>
            <label>
              {ad.lease ? tr("Bérleti díj (Ft/hó)") : tr("Irányár (M Ft)")}
              <input
                required
                type="number"
                step={ad.lease ? 1 : 0.1}
                min={ad.lease ? 1 : 0.1}
                max={ad.lease ? 100000000 : 99999}
                placeholder={ad.lease ? "335000" : "104,9"}
                value={ad.cost}
                onChange={(e) => change({ cost: e.target.value })}
              />
            </label>
            <label>
              {tr("Alapterület (m²)")}
              <input
                required
                type="number"
                min="1"
                max="99999"
                placeholder="62"
                value={ad.size}
                onChange={(e) => change({ size: e.target.value })}
              />
            </label>
            <label>
              {tr("Szobák száma")}
              <input
                required
                type="number"
                min="1"
                step=".5"
                max="100"
                placeholder="3"
                value={ad.rooms}
                onChange={(e) => change({ rooms: e.target.value })}
              />
            </label>
            <label>
              {tr("Hirdető")}
              <select
                value={ad.seller}
                onChange={(e) =>
                  change({ seller: e.target.value as Ad["seller"] })
                }
              >
                <option value="Magánszemély">{tr("Magánszemély")}</option>
                <option value="Ingatlanközvetítő">
                  {tr("Ingatlanközvetítő")}
                </option>
              </select>
            </label>
          </div>
          {!ad.lease && ad.city.trim().toLowerCase() === "budapest" && (
            <label>
              {tr("Budapesti kerület", "Budapest district")}
              <select
                value={ad.district ?? ""}
                onChange={(e) =>
                  change({ district: e.target.value || undefined })
                }
              >
                <option value="">{tr("Nincs megadva", "Not specified")}</option>
                {districtNames.map((n) => (
                  <option key={n} value={n.split(" ")[0]}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}
          {ad.lease && (
            <LeaseFields
              city={ad.city}
              value={ad.lease}
              change={(lease) => change({ lease })}
            />
          )}
          <fieldset>
            <legend>{tr("Jellemzők")}</legend>
            <div className="pills">
              {features.map((f) => (
                <button
                  type="button"
                  key={f}
                  className="chip"
                  aria-pressed={ad.features.includes(f)}
                  onClick={() => change({ features: toggle(ad.features, f) })}
                >
                  {tr(f)}
                </button>
              ))}
            </div>
          </fieldset>
        </section>
      ) : step === 1 ? (
        <section className="sales-panel sales-flow">
          <h2>{tr("Mutasd meg az otthonod")}</h2>
          <p>
            {tr(
              "Tölts fel legfeljebb 8 fotót. Az első lesz a borítókép. A mintaképekkel kipróbálhatod az előnézetet, de közzétenni csak saját fotóval lehet.",
              "Upload up to 8 photos. The first is the cover. Try the preview with sample images, but publishing needs your own photos."
            )}
          </p>
          {ad.photos.length > 0 && (
            <div className="sales-photos">
              {ad.photos.map((src, i) => (
                <div key={src}>
                  <button
                    type="button"
                    aria-label={tr("Legyen borítókép")}
                    aria-pressed={i === 0}
                    onClick={() =>
                      change({
                        photos: [src, ...ad.photos.filter((x) => x !== src)],
                      })
                    }
                  >
                    <Image
                      unoptimized
                      width={150}
                      height={112}
                      alt=""
                      src={src}
                    />
                  </button>
                  <button
                    type="button"
                    className="sales-remove"
                    aria-label={tr("Fotó törlése")}
                    onClick={() => change({ photos: toggle(ad.photos, src) })}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <input
            type="file"
            aria-label={tr("Fotók feltöltése")}
            disabled={busy || ad.photos.length >= 8}
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? [])
              e.target.value = ""
              if (!files.length) return
              if (files.length + ad.photos.length > 8) {
                warn("Összesen 8 képet választhatsz.")
                return
              }
              setBusy(true)
              warn("")
              try {
                const photos = [...ad.photos]
                for (const file of files) {
                  const src = await localPhoto(file)
                  if (!photos.includes(src)) photos.push(src)
                }
                update((prev) => ({ ...prev, photos }))
              } catch {
                warn(
                  "Ezt a képet nem tudtam beolvasni. Próbálj JPG vagy PNG képet."
                )
              } finally {
                setBusy(false)
              }
            }}
          />
          {busy && <TileStatus label={tr("Fotók előkészítése…")} />}
          {error && <p role="alert">{error}</p>}
          <div className="sales-photos">
            {[1, 8, 3, 16, 11, 12].map(photo).map((src, i) => (
              <button
                type="button"
                key={src}
                aria-label={tr("Mintakép ") + (i + 1)}
                disabled={
                  busy || (!ad.photos.includes(src) && ad.photos.length >= 8)
                }
                aria-pressed={ad.photos.includes(src)}
                onClick={() => change({ photos: toggle(ad.photos, src) })}
              >
                <Image unoptimized src={src} width={150} height={112} alt="" />
                {ad.photos.includes(src) && <Check size={18} />}
              </button>
            ))}
          </div>
          <div className="sales-plan">
            <label>
              {tr("Alaprajz (opcionális)")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ""
                  if (!file) return
                  setBusy(true)
                  warn("")
                  try {
                    const floorPlan = await localPhoto(file)
                    update((prev) => ({ ...prev, floorPlan }))
                  } catch {
                    warn(
                      "Az alaprajz nem olvasható. Válassz JPG, PNG vagy WebP képet."
                    )
                  } finally {
                    setBusy(false)
                  }
                }}
              />
            </label>
            {ad.floorPlan && (
              <>
                <Image
                  src={ad.floorPlan}
                  alt={tr("Feltöltött alaprajz")}
                  width={400}
                  height={300}
                  unoptimized
                />
                <button
                  type="button"
                  disabled={busy}
                  className="chip"
                  onClick={() => change({ floorPlan: undefined })}
                >
                  {tr("Alaprajz törlése")}
                </button>
              </>
            )}
          </div>
          <label>
            {tr("Leírás")}
            <textarea
              maxLength={4000}
              rows={5}
              value={ad.description}
              placeholder={tr(
                "Milyen itt élni? Mit érdemes tudni a környékről?",
                "What is it like to live here? What should people know about the area?"
              )}
              onChange={(e) => change({ description: e.target.value })}
            />
          </label>
          <button
            className="inline"
            type="button"
            onClick={() => preview(tryText ? undefined : Date.now())}
          >
            <Sparkles /> {tr("Lea szövegjavaslata", "Suggest a description")}
          </button>
          {tryText && (
            <LeaPause at={tryText} label={tr("Leírás összeállítása…")}>
              <div className="sales-callout">
                <p>{description(ad)}</p>
                <button
                  className="chip"
                  type="button"
                  onClick={() => {
                    change({ description: description(ad) })
                    preview(undefined)
                    optimize(true)
                  }}
                >
                  {tr("Szöveg használata", "Use description")}
                </button>
              </div>
            </LeaPause>
          )}
          {optimized && (
            <small>
              {tr("Lea javaslatát beillesztettük.", "Description added.")}
            </small>
          )}
          {!ad.photos.length && (
            <p>Válassz legalább egy fotót a folytatáshoz.</p>
          )}
        </section>
      ) : (
        <section className="sales-panel sales-review">
          <div>
            <Image
              unoptimized
              width={660}
              height={495}
              alt={title(ad)}
              src={ad.photos[cover] ?? ad.photos[0]!}
            />
            <div className="sales-photos">
              {ad.photos.map((src, i) => (
                <button
                  type="button"
                  aria-pressed={cover === i}
                  key={src}
                  onClick={() => show(i)}
                >
                  <Image
                    unoptimized
                    width={100}
                    height={75}
                    src={src}
                    alt={tr("Fotó ") + (i + 1)}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <div
              className="sales-buttons publication-status"
              role="group"
              aria-label={tr("Megjelenés")}
            >
              <button
                type="button"
                className="chip"
                aria-pressed={!ad.soon}
                onClick={() => change({ soon: false })}
              >
                {ad.lease ? tr("Kiadó") : tr("Eladó")}
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={!!ad.soon}
                onClick={() => change({ soon: true })}
              >
                {tr("Hamarosan")}
              </button>
            </div>
            {ad.soon && (
              <p>
                {tr(
                  "Előhirdetésként mérheted fel a keresletet. A Hirdetéseim alatt indíthatod a hirdetést.",
                  "A preview listing lets you gauge demand. Start the sale from My listings."
                )}
              </p>
            )}
            <h2 className="review-price">{tr(asking(ad))}</h2>
            <h3>{title(ad)}</h3>
            <p>
              {tr(ad.kind)} · {ad.size} m² · {ad.rooms} {tr("szoba")}
            </p>
            <p>{ad.features.map((f) => tr(f)).join(" · ")}</p>
            <p>{ad.description}</p>
            <p>{ad.seller}</p>
            {ad.lease ? (
              <RentCosts ad={ad} lease={ad.lease} />
            ) : (
              <DemandPreview ad={ad} draft />
            )}
            {ad.floorPlan && (
              <div className="sales-plan">
                <h3>{tr("Alaprajz")}</h3>
                <Image
                  src={ad.floorPlan}
                  alt={tr("Alaprajz")}
                  width={480}
                  height={360}
                  unoptimized
                />
              </div>
            )}
          </div>
        </section>
      )}
      <div className="sales-line">
        <button
          type="button"
          className="inline"
          onClick={() => (step ? move(step - 1) : cancel())}
        >
          <ArrowLeft /> {step ? tr("Vissza") : tr("Mégse")}
        </button>
        <div className="sales-buttons">
          {!ad.id && (
            <button
              type="button"
              disabled={busy}
              className="chip"
              onClick={() => saveDraft(ad)}
            >
              {tr("Piszkozat mentése")}
            </button>
          )}
          <Button
            key={step}
            type="submit"
            className="action"
            disabled={busy || (step === 1 && !ad.photos.length)}
          >
            {step === 2
              ? ad.id
                ? tr("Módosítások mentése")
                : ad.soon
                  ? tr("Előhirdetés mentése")
                  : tr("Hirdetés mentése", "Save listing")
              : step === 1
                ? tr("Előnézet")
                : tr("Tovább")}
            <ArrowRight />
          </Button>
        </div>
      </div>
      <p className="note">
        {tr(
          "A mentés privát. A Hirdetéseim alatt saját fotókkal és leírással teheted közzé az ingatlant.",
          "Saving is private. Publish from My listings using your own photos and description."
        )}
      </p>
    </form>
  )
}
