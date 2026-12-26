import { FloorPlan } from "./floor-plan"
import { useRef, useState } from "react"
import Image from "next/image"
import { ListingPhoto } from "./tile-field"
import { Button } from "@workspace/ui/components/button"
import { Modal } from "@workspace/ui/components/dialog"
import {
  ArrowLeft,
  Heart,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  PanelsTopLeft,
  Check,
  Copy,
} from "lucide-react"
import { price, photo, money, perMeter, address, type Home } from "@/lib/homes"
import { PropertyInfo } from "./property-info"
import type { ReactNode } from "react"

type Props = {
  h: Home
  favorite: boolean
  back: () => void
  companion: ReactNode
  toggle: () => void
}
export function Detail({ h, favorite, back, toggle, companion }: Props) {
  const [index, move] = useState(0)
  const [panel, set] = useState<"contact" | "callback" | "sent" | null>(null)
  const [phone, reveal] = useState(false)
  const [plan, showPlan] = useState(false)
  const hasPlan = h.id === "lagymanyos" || h.id === "kelenfold"
  const [copied, copy] = useState(false)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const multi = h.photos.length > 1
  function step(by: number) {
    showPlan(false)
    move((current) => (current + h.photos.length + by) % h.photos.length)
  }
  const src = photo(h.photos[index]!)
  const stats = [
    ["Alapterület", h.size + " m²"],
    ["Szobák", h.rooms],
    ["Négyzetméterár", money(perMeter(h))],
    ...(h.kind === "Lakás"
      ? [
          ["Galéria", h.gallery ? "Van" : "Nincs"],
          ["Emelet", h.floor + ". emelet"],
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
            aria-label="Előző kép"
            onClick={() => step(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="flip right"
            aria-label="Következő kép"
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
              Vissza
            </button>
            <div className="controls">
              <button
                className="chip"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      location.origin + location.pathname + "?home=" + h.id
                    )
                    copy(true)
                  } catch {
                    window.prompt(
                      "Hivatkozás másolása",
                      location.origin + location.pathname + "?home=" + h.id
                    )
                  }
                }}
              >
                {copied ? <Check /> : <Copy />}
                {copied ? "Másolva" : "Link másolása"}
              </button>
              <button className="chip" onClick={toggle} aria-pressed={favorite}>
                <Heart fill={favorite ? "currentColor" : "none"} />
                {favorite ? "Mentve" : "Mentés"}
              </button>
            </div>
          </div>
          <div className="detail-overview">
            <section
              className="photo-strip"
              aria-label="Ingatlanfotók"
              onKeyDown={(event) => {
                if (!multi || !["ArrowLeft", "ArrowRight"].includes(event.key))
                  return
                event.preventDefault()
                step(event.key === "ArrowLeft" ? -1 : 1)
              }}
            >
              <div
                className="gallery"
                onTouchStart={(e) => {
                  const start = e.touches[0]
                  touch.current =
                    start && e.touches.length === 1
                      ? { x: start.clientX, y: start.clientY }
                      : null
                }}
                onTouchEnd={(e) => {
                  const end = e.changedTouches[0],
                    start = touch.current
                  if (!multi || !start || !end) return
                  const dx = end.clientX - start.x
                  if (
                    Math.abs(dx) > 45 &&
                    Math.abs(dx) > 1.5 * Math.abs(end.clientY - start.y)
                  )
                    step(dx < 0 ? 1 : -1)
                  touch.current = null
                }}
              >
                {plan ? (
                  <FloorPlan home={h} />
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
                      <Image unoptimized fill src={photo(id)} alt="" />
                    </button>
                  ))}
                  {hasPlan && (
                    <button
                      className="show-plan"
                      aria-pressed={plan}
                      onClick={() => showPlan(!plan)}
                    >
                      <PanelsTopLeft size={17} />
                      Alaprajz
                    </button>
                  )}
                </div>
              )}
            </section>
            <div>
              <div className="detail-heading">
                <div>
                  <h1>{price(h.price)}</h1>
                  <p>{address(h)}</p>
                </div>
                <div className="contact-block">
                  <div className="booking-actions">
                    <Button
                      className="action"
                      aria-expanded={phone}
                      onClick={() => reveal(!phone)}
                    >
                      <Phone />
                      {phone ? "Telefonszám elrejtése" : "Telefonszám mutatása"}
                    </Button>
                    <Button
                      variant="outline"
                      aria-label="Üzenet írása"
                      title="Üzenet írása"
                      onClick={() => set("contact")}
                    >
                      <Mail />
                    </Button>
                  </div>
                  {phone && (
                    <div className="contact-number">
                      <b>+36 30 ••• •• ••</b>
                      <span>Demó · nem hívható</span>
                      <button
                        className="inline"
                        onClick={() => set("callback")}
                      >
                        Visszahívást kérek
                      </button>
                    </div>
                  )}
                  <p className="contact-hint">
                    A megtekintést telefonon egyeztetheted a hirdetővel.
                  </p>
                </div>
              </div>
              <dl>
                {stats.map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <PropertyInfo home={h} />
        </div>
        {companion}
      </div>
      {(panel === "contact" || panel === "callback") && (
        <Modal
          title={
            panel === "callback" ? "Visszahívás kérése" : "Kapcsolatfelvétel"
          }
          onClose={() => set(null)}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              set("sent")
            }}
          >
            <p>
              {h.seller} · {h.area} · {price(h.price)}
            </p>
            {panel === "callback" ? (
              <label>
                Telefonszámod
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
                E-mail-címed
                <input type="email" placeholder="pelda@email.hu" required />
              </label>
            )}
            <label>
              Üzenet
              <textarea
                required
                rows={4}
                defaultValue={
                  panel === "callback"
                    ? "Jó napot kívánok! Kérem, hívjon vissza, hogy egyeztessünk a megtekintésről."
                    : "Jó napot kívánok! Érdekelne az ingatlan. Mikor tudnám megnézni?"
                }
              />
            </label>
            <p className="note">Ez egy próba, az üzenetet nem továbbítjuk.</p>
            <Button className="action" type="submit">
              Küldés kipróbálása
            </Button>
          </form>
        </Modal>
      )}
      {panel === "sent" && (
        <Modal title="Sikeres próba" onClose={() => set(null)}>
          <div className="stack">
            <p>Az üzenetet nem mentettük el és nem küldtük el a hirdetőnek.</p>
            <Button className="action" onClick={() => set(null)}>
              Rendben
            </Button>
          </div>
        </Modal>
      )}
    </main>
  )
}
