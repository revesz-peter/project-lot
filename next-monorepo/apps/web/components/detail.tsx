import { EnquiryButton } from "./publication"
import { ReportButton } from "./safety"
import { useCatalogue } from "@/lib/public-catalogue"
import { useCopy } from "./language"
import { useViewCount } from "./reach"
import { SimilarPhotos } from "./similar-photos"
import { AreaFacts, VisitList } from "./visit-tools"
import type { Filters } from "@/lib/search"
import { HomeNote } from "./home-note"
import { FloorPlan } from "./floor-plan"
import { useRef, useState } from "react"
import Image from "next/image"
import { ListingPhoto } from "./tile-field"
import { Button } from "@workspace/ui/components/button"
import { Modal } from "@workspace/ui/components/dialog"
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  PanelsTopLeft,
  Check,
  Copy,
} from "lucide-react"
import { useStored } from "@/lib/account-store"
import {
  homePrice,
  homePhoto,
  money,
  depositAmount,
  perMeter,
  address,
  type Home,
} from "@/lib/homes"
import { PropertyInfo } from "./property-info"
import type { ReactNode } from "react"

type Props = {
  items?: Home[]
  watch?: () => void
  shot: number
  open: (home: Home, id: number) => void
  filters: Filters
  h: Home
  favorite: boolean
  back: () => void
  companion: ReactNode
  toggle: () => void
}
export function Detail({
  h,
  watch,
  items,
  shot,
  open,
  filters,
  favorite,
  back,
  toggle,
  companion,
}: Props) {
  const tr = useCopy()
  useViewCount(h.id)

  const [index, move] = useState(Math.max(0, h.photos.indexOf(shot)))
  const [panel, set] = useState<"contact" | "callback" | "sent" | null>(null)
  const [phone, reveal] = useState(false)
  const [plan, showPlan] = useState(false)
  const hasPlan = !!(h.layout || h.floorPlan)
  const [request, storeRequest] = useStored("rent-request:" + h.id, "")
  const owned = useCatalogue()?.mine.some((r) => r.id === h.id)
  const [failed, fail] = useState(false)
  const link = h.lease
    ? "?view=kiado&listing=" + encodeURIComponent(h.id)
    : "?home=" + h.id
  const [copied, copy] = useState(false)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const multi = h.photos.length > 1
  function step(by: number) {
    showPlan(false)
    move((current) => (current + h.photos.length + by) % h.photos.length)
  }
  const src = homePhoto(h, index)
  const stats = [
    ["Alapterület", h.size + " m²"],
    ["Szobák", h.rooms],
    [h.lease ? "Lakbér / m²" : "Négyzetméterár", money(perMeter(h))],
    ...(h.lease
      ? [
          ["Kaució", money(depositAmount(h))],
          ["Minimum időtartam", h.lease.months + " hónap"],
          ["Költözhető", h.details.available],
          ["Bútorozottság", h.lease.furnished],
          ["Kisállat", h.lease.pets ? "Hozható" : "Nem hozható"],
        ]
      : []),
    ...(h.custom
      ? []
      : h.kind === "Lakás"
        ? [
            ["Galéria", h.gallery ? "Van" : "Nincs"],
            ["Emelet", h.floor === 0 ? "Földszint" : h.floor + ". emelet"],
            ["Lift", h.lift ? "Van" : "Nincs"],
            ["Erkély", h.balcony ? h.balcony + " m²" : "Nincs"],
          ]
        : [
            ["Földszinti hálószoba", h.groundBedroom ? "Van" : "Nincs"],
            ["Kert", h.gardenSize + " m²"],
            ["Telek", h.plot + " m²"],
            ["Garázs", h.garage + " beálló"],
          ]),
    ["Hirdető", h.seller],
  ]
  const controls = (
    <>
      {h.photos.length > 1 && (
        <>
          <button
            className="flip left"
            aria-label={tr("Előző kép")}
            onClick={() => step(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="flip right"
            aria-label={tr("Következő kép")}
            onClick={() => step(1)}
          >
            <ChevronRight />
          </button>
          <span className="counter">
            {index + 1} / {h.photos.length}
          </span>
        </>
      )}
    </>
  )
  return (
    <main className="shell detail">
      <div className="detail-grid">
        <div>
          <div className="actions detail-toolbar">
            <button className="inline" onClick={back}>
              <ArrowLeft />
              {tr("Vissza")}
            </button>
            <div className="controls">
              <button
                className="chip"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      location.origin + location.pathname + link
                    )
                    copy(true)
                  } catch {
                    window.prompt(
                      "Hivatkozás másolása",
                      location.origin + location.pathname + link
                    )
                  }
                }}
              >
                {copied ? <Check /> : <Copy />}
                {copied ? tr("Másolva") : tr("Link másolása")}
              </button>
              <button className="chip" onClick={toggle} aria-pressed={favorite}>
                <Bookmark fill={favorite ? "currentColor" : "none"} />
                {favorite ? tr("Mentve") : tr("Mentés")}
              </button>
            </div>
          </div>
          <div className="detail-overview">
            <section
              className="photo-strip"
              aria-label={tr("Ingatlanfotók")}
              onKeyDown={(event) => {
                if (
                  plan ||
                  !multi ||
                  !["ArrowLeft", "ArrowRight"].includes(event.key)
                )
                  return
                event.preventDefault()
                step(event.key === "ArrowLeft" ? -1 : 1)
              }}
            >
              <div
                className={plan && h.layout ? "gallery plan-active" : "gallery"}
                onTouchStart={(e) => {
                  if (plan) return
                  const start = e.touches[0]
                  touch.current =
                    start && e.touches.length === 1
                      ? { x: start.clientX, y: start.clientY }
                      : null
                }}
                onTouchEnd={(e) => {
                  if (plan) return
                  const end = e.changedTouches[0],
                    start = touch.current
                  if (plan || !multi || !start || !end) return
                  const dx = end.clientX - start.x
                  if (
                    Math.abs(dx) > 45 &&
                    Math.abs(dx) > 1.5 * Math.abs(end.clientY - start.y)
                  )
                    step(dx < 0 ? 1 : -1)
                  touch.current = null
                }}
              >
                {plan && h.floorPlan ? (
                  <Image
                    fill
                    unoptimized
                    src={h.floorPlan}
                    alt={tr("Alaprajz")}
                    style={{ objectFit: "contain" }}
                  />
                ) : plan ? (
                  <FloorPlan
                    home={h}
                    photoIndex={index}
                    view={(i) => {
                      move(i)
                      showPlan(false)
                    }}
                  />
                ) : (
                  <>
                    <ListingPhoto
                      key={src}
                      fill
                      unoptimized
                      loading="eager"
                      src={src}
                      alt={
                        h.area + " – " + h.kind + ", " + (index + 1) + ". kép"
                      }
                    />
                    {controls}
                  </>
                )}
              </div>
              {(multi || hasPlan) && (
                <div className="photo-choices">
                  {h.photos.map((id, i) => (
                    <button
                      type="button"
                      key={id}
                      aria-label={i + 1 + ". kép"}
                      aria-pressed={!plan && i === index}
                      onClick={() => {
                        showPlan(false)
                        move(i)
                      }}
                    >
                      <Image unoptimized fill src={homePhoto(h, i)} alt="" />
                    </button>
                  ))}
                  {hasPlan && (
                    <button
                      className="show-plan"
                      aria-pressed={plan}
                      onClick={() => showPlan(!plan)}
                    >
                      <PanelsTopLeft size={17} />
                      {tr("Alaprajz")}
                    </button>
                  )}
                </div>
              )}
              {!plan && h.photos[index]! > 0 && (
                <SimilarPhotos
                  items={items}
                  home={h}
                  id={h.photos[index]!}
                  plan={() => showPlan(true)}
                  open={open}
                />
              )}
            </section>
            <div>
              <div className="detail-heading">
                <div>
                  {h.soon && (
                    <span className="budget-match">
                      {tr("Hamarosan · előhirdetés")}
                    </span>
                  )}
                  <h1>{tr(homePrice(h))}</h1>
                  <p>{address(h)}</p>
                  {!h.custom && (
                    <small className="sample-notice">
                      {tr(
                        "Mintahirdetés · illusztrációs fotók",
                        "Sample listing · illustrative photos"
                      )}
                    </small>
                  )}
                </div>
                <div className="contact-block">
                  {h.soon && watch && (
                    <button className="chip early-notice" onClick={watch}>
                      {tr("Értesítést kérek az indulásról")}
                    </button>
                  )}
                  {h.liveVersion ? (
                    <>
                      <EnquiryButton home={h} />
                      {!owned && <ReportButton target={{ id: h.id }} />}
                    </>
                  ) : (
                    <>
                      <div className="booking-actions">
                        <Button
                          className="action"
                          aria-expanded={phone}
                          onClick={() => reveal(!phone)}
                        >
                          <Phone />
                          {phone
                            ? tr("Telefonszám elrejtése")
                            : tr("Telefonszám mutatása")}
                        </Button>
                        <Button
                          variant="outline"
                          aria-label={tr("Üzenet írása")}
                          title={tr("Üzenet írása")}
                          onClick={() => set("contact")}
                        >
                          <Mail />
                        </Button>
                      </div>
                      {phone && (
                        <div className="contact-number">
                          <b>+36 30 ••• •• ••</b>
                          <span>{tr("Demó · nem hívható")}</span>
                          <button
                            className="inline"
                            onClick={() => set("callback")}
                          >
                            {tr("Visszahívást kérek")}
                          </button>
                        </div>
                      )}
                      <p className="contact-hint">
                        {tr(
                          "A megtekintést telefonon egyeztetheted a hirdetővel.",
                          "Call the advertiser to arrange a viewing."
                        )}
                      </p>
                    </>
                  )}
                </div>
              </div>
              <dl>
                {stats.map(([name, value]) => (
                  <div key={name}>
                    <dt>{tr(String(name))}</dt>
                    <dd>{tr(String(value))}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          {favorite && <HomeNote key={h.id} id={h.id} />}
          <AreaFacts home={h} trip={filters.trip} />
          <VisitList home={h} filters={filters} />
          <PropertyInfo home={h} />
        </div>
        {companion}
      </div>
      {(panel === "contact" || panel === "callback") && (
        <Modal
          title={
            panel === "callback"
              ? tr("Visszahívás kérése")
              : tr("Kapcsolatfelvétel")
          }
          onClose={() => set(null)}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (
                h.lease &&
                !storeRequest(
                  String(new FormData(e.currentTarget).get("message")).trim()
                )
              ) {
                fail(true)
                return
              }
              set("sent")
            }}
          >
            <p>
              {h.seller} · {h.area} · {tr(homePrice(h))}
            </p>
            {panel === "callback" ? (
              <label>
                {tr("Telefonszámod")}
                <input
                  required
                  type="tel"
                  pattern={String.raw`\+?(?:[ \(\)\-]*[0-9]){7,15}[ \(\)\-]*`}
                  title="7–15 számjegyet adj meg, például +36 30 123 4567."
                  placeholder="+36 30 …"
                  minLength={7}
                  maxLength={25}
                />
              </label>
            ) : (
              <label>
                {tr("E-mail-címed")}
                <input type="email" placeholder="pelda@email.hu" required />
              </label>
            )}
            <label>
              {tr("Üzenet")}
              <textarea
                name="message"
                maxLength={700}
                required
                rows={4}
                defaultValue={
                  panel === "callback"
                    ? "Jó napot kívánok! Kérem, hívjon vissza, hogy egyeztessünk a megtekintésről."
                    : request ||
                      "Jó napot kívánok! Érdekelne az ingatlan. Mikor tudnám megnézni?"
                }
              />
            </label>
            <p className="note">
              {h.lease
                ? "Csak az üzenet szövegét mentjük. A demó nem küld üzenetet."
                : "Ez egy próba, az üzenetet nem továbbítjuk."}
            </p>
            {failed && <p role="alert">{tr("Nem sikerült a mentés.")}</p>}
            <Button className="action" type="submit">
              {h.lease ? tr("Érdeklődés mentése") : tr("Küldés kipróbálása")}
            </Button>
          </form>
        </Modal>
      )}
      {panel === "sent" && (
        <Modal title={tr("Sikeres próba")} onClose={() => set(null)}>
          <div className="stack">
            <p>
              {h.lease
                ? "Az érdeklődést mentettük."
                : "Az üzenetet nem mentettük el és nem küldtük el a hirdetőnek."}
            </p>
            <Button className="action" onClick={() => set(null)}>
              {tr("Rendben")}
            </Button>
          </div>
        </Modal>
      )}
    </main>
  )
}
