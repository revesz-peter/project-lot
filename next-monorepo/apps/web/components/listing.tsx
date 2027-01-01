import { Go } from "./go"
import { listingUrl } from "@/lib/publication"
import { useCopy } from "./language"
import { useState } from "react"
import { motion } from "motion/react"
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  MapPin,
  Expand,
  DoorOpen,
  Bookmark,
  EyeOff,
} from "lucide-react"
import { areaOf, journey, environment, unpackTrip } from "@/lib/neighborhood"
import {
  priceDrop,
  price,
  homePhoto,
  homePrice,
  money,
  perMeter,
  type Home,
} from "@/lib/homes"
import { today } from "@/lib/rentals"
import { monthly } from "@/lib/lea"
import { ListingPhoto } from "./tile-field"

export function FreshControls({
  count,
  offset,
  setOffset,
  all,
  href,
}: {
  href: string
  count: number
  offset: number
  setOffset: (n: number) => void
  all: () => void
}) {
  const tr = useCopy()

  return (
    <div className="controls">
      <Go className="all inline" href={href} go={all}>
        {tr("Összes")}
        <span> {tr("megtekintése")}</span>
        <ArrowRight />
      </Go>
      <button
        className="circle prev"
        disabled={count <= 4}
        aria-label={tr("Előző hirdetések")}
        onClick={() => {
          setOffset((offset + count - 1) % count)
        }}
      >
        <ChevronLeft />
      </button>
      <button
        className="circle"
        disabled={count <= 4}
        aria-label={tr("Következő hirdetések")}
        onClick={() => {
          setOffset((offset + 1) % count)
        }}
      >
        <ChevronRight />
      </button>
    </div>
  )
}
export function Listing({
  first = false,
  trip,
  quiet,
  landing,
  hide,
  withinBudget,
  h,
  favorite,
  open,
  toggle,
}: {
  // The largest image on arrival. Load it before the rest.
  first?: boolean
  landing: boolean
  trip?: string
  quiet?: boolean
  withinBudget: boolean
  hide?: () => void
  h: Home
  favorite: boolean
  open: () => void
  toggle: () => void
}) {
  const tr = useCopy()

  const rental = h.lease
  const label = tr(homePrice(h))
  const place = h
  const route = unpackTrip(trip)
  const Heading = landing ? "h3" : "h2"
  const [index, move] = useState(0)
  return (
    <motion.article
      initial={{ y: 4 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.26 }}
      className={rental ? "listing rent-card" : "listing"}
    >
      <div className="cover">
        {h.featured && (
          <span className="listing-featured">{tr("Kiemelt", "Featured")}</span>
        )}
        <ListingPhoto
          key={index}
          src={homePhoto(h, index)}
          alt={h.area + " – " + h.kind}
          fill
          sizes="(max-width:620px) 90vw,(max-width:1000px) 46vw, 25vw"
          loading={first && !index ? "eager" : "lazy"}
          fetchPriority={first && !index ? "high" : "auto"}
        />
        {!rental && priceDrop(h) > 0 && (
          <span
            className="price-cut"
            title={tr("Eredeti irányár · ") + price(h.details.originalPrice!)}
          >
            <span className="sr-only">{tr("Árcsökkenés")} </span>−
            {price(priceDrop(h))}
          </span>
        )}
        {hide && (
          <button
            type="button"
            className="heart hide-home"
            aria-label={tr("Elrejtés · ") + h.area}
            title={tr("Hirdetés elrejtése a keresésekből")}
            onClick={hide}
          >
            <EyeOff />
          </button>
        )}
        <button
          className="heart"
          aria-label={
            favorite ? tr("Eltávolítás a mentésekből") : tr("Mentés a listára")
          }
          aria-pressed={favorite}
          onClick={toggle}
        >
          <Bookmark fill={favorite ? "currentColor" : "none"} />
        </button>
        {h.photos.length > 1 && (
          <>
            <button
              className="flip left"
              aria-label={tr("Előző kép")}
              onClick={() =>
                move((index + h.photos.length - 1) % h.photos.length)
              }
            >
              <ChevronLeft />
            </button>
            <button
              className="flip right"
              aria-label={tr("Következő kép")}
              onClick={() => move((index + 1) % h.photos.length)}
            >
              <ChevronRight />
            </button>
            <div className="dots">
              {h.photos.map((id, i) => (
                <i key={id} data-active={index === i} />
              ))}
            </div>
          </>
        )}
      </div>
      <div className="price-line">
        <Heading>
          <Go
            href={listingUrl(h.id)}
            go={open}
            aria-label={(h.area || h.city) + ", " + label}
          >
            {label}
          </Go>
        </Heading>
        {!rental && <span>{money(perMeter(h))}/m²</span>}
      </div>
      {(quiet || route) && (
        <span className="budget-match">
          {[
            route &&
              journey(areaOf(place), route.hub, route.mode) +
                " perc az úti célig",
            quiet && environment(areaOf(place)).noise + " dB kint",
          ]
            .filter(Boolean)
            .join(" · ")}{" "}
          {tr("· minta")}
        </span>
      )}
      <small className="sample-note">
        {h.liveVersion
          ? tr("Nyilvános hirdetés", "Published listing")
          : tr("Mintahirdetés", "Sample listing")}
      </small>
      {h.soon && (
        <span className="budget-match">{tr("Hamarosan · előhirdetés")}</span>
      )}
      {withinBudget && (
        <span className="budget-match">
          {tr("Most már belefér a keretedbe")}
        </span>
      )}
      <p className="location">
        <MapPin />
        {h.city}
        {place.district && !h.area.startsWith(place.district)
          ? " " + place.district + tr(" kerület")
          : ""}
        {h.area && ", " + h.area}
      </p>
      <div className="facts">
        <span>
          <Expand />
          {h.size} m²
        </span>
        <span>
          <DoorOpen />
          {h.rooms} {tr("szoba")}
        </span>
        <span>
          {h.details.material === "Panel"
            ? tr("Panellakás", "Prefab flat")
            : tr(h.kind)}
        </span>
        {!landing && h.kind === "Lakás" && h.details.condition && (
          <span>{tr(h.details.condition)}</span>
        )}
        {(h.floorPlan || h.layout) && (
          <span className="plan-tag">{tr("Alaprajz")}</span>
        )}
      </div>
      {rental && !landing && (
        <div className="rent-facts">
          <strong>
            {tr("Becsült havi összeg ·")} {money(monthly(h))}
          </strong>
          <p>
            {tr(rental.furnished)}
            {rental.pets && tr(" · Kisállat hozható")}
          </p>
          <p>
            {rental.deposit} {tr("havi kaució ·")}{" "}
            {rental.available && rental.available > today()
              ? rental.available + tr("-tól")
              : tr("Azonnal")}
          </p>
        </div>
      )}
    </motion.article>
  )
}
