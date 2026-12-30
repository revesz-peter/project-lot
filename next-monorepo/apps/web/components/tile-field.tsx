"use client"
import { useCopy } from "./language"

import { useEffect, useState, type ReactNode } from "react"
import Image, { type ImageProps } from "next/image"
import {
  ArrowRight,
  MapPin,
  Wallet,
  House,
  Ruler,
  ScanSearch,
  PanelsTopLeft,
  Trees,
  type LucideIcon,
} from "lucide-react"
import { labels, normalize, type Filters } from "@/lib/search"
import { Orb } from "./brand"
import { useMotionPreference } from "./use-motion-preference"

type Tag = { text: string; icon: LucideIcon }
const icons: Partial<Record<keyof Filters, LucideIcon>> = {
  place: MapPin,
  kind: House,
  min: Wallet,
  max: Wallet,
  size: Ruler,
  maxSize: Ruler,
  rooms: PanelsTopLeft,
  garden: Trees,
  gardenSize: Trees,
}
const examples: Tag[] = [
  { icon: MapPin, text: "Erkélyes lakás Budán" },
  { icon: Wallet, text: "Újbuda 85 M Ft-ig" },
  { icon: Trees, text: "Kertes ház Érden" },
  { icon: House, text: "Két szoba a metró mellett" },
]
function searchTags(filters: Filters, query?: string) {
  const criteria = labels(filters).map(([key, text]) => ({
    text,
    icon: icons[key] ?? ScanSearch,
  }))
  const name =
    query?.trim() ||
    criteria
      .slice(0, 2)
      .map((c) => c.text)
      .join(" · ")
  if (!name) return examples
  return [
    { text: name, icon: ScanSearch },
    ...criteria.filter((c) => !name.includes(c.text)),
  ].slice(0, 4)
}

// One repeating strip extends a full pattern past the right edge for a seamless loop.
function TileField({ tags }: { tags?: Tag[] }) {
  const tr = useCopy()
  return (
    <div className="tile-field" aria-hidden="true">
      <div className="tile-stream" />
      {tags?.map(({ icon: Icon, text }, i) => (
        <span className="tile-marker" key={i}>
          <span>
            <Icon size={16} />
            <span className="tag-name">{tr(text)}</span>
          </span>
        </span>
      ))}
    </div>
  )
}

export function SearchScan({
  filters,
  query,
  skip,
}: {
  filters: Filters
  query?: string
  skip: () => void
}) {
  const tr = useCopy()

  return (
    <section className="search-scan" aria-label={tr("Keresés folyamatban")}>
      <div className="scan-heading">
        <h1 role="status">
          <Orb size={30} loading />
          {tr("Átnézem a hirdetéseket…")}
        </h1>
        <button className="inline" type="button" onClick={skip}>
          {tr("Kihagyás")} <ArrowRight />
        </button>
      </div>
      <TileField tags={searchTags(filters, query)} />
    </section>
  )
}

export function TileStatus({
  label,
  page = false,
}: {
  label: string
  page?: boolean
}) {
  const tr = useCopy()
  return (
    <div className="tile-status" role="status">
      <TileField />
      <span>
        {page && <Orb size={26} loading />}
        {tr(label)}
      </span>
    </div>
  )
}

function topic(question: string) {
  const q = normalize(question)
  if (/\bar|iranyar|negyzetmeterar|keret|olcs|draga|mennyibe/.test(q))
    return "Árak összevetése"
  if (/futes|rezsi|koltseg/.test(q)) return "Fenntartási adatok"
  if (/lift|erkely|garazs|kert|szoba|galeria/.test(q))
    return "Ingatlan jellemzői"
  if (/kornyek|metro|kozlekedes/.test(q)) return "Környék és közlekedés"
  if (/kiemel|hirdes/.test(q)) return "Kiemelés a Pro csomagban"
  if (/vevo|erdeklod|mentes/.test(q)) return "Vevői igények"
  return "Lea átnézi az adatokat…"
}

// The answer is stored immediately. Its timestamp keeps a return to chat
// history from replaying the animation or losing a reply on navigation.
export function LeaPause({
  at,
  question,
  label,
  reserve = false,
  children,
}: {
  at?: number
  question?: string
  label?: string
  reserve?: boolean
  children: ReactNode
}) {
  const reduced = useMotionPreference(false)
  const [until] = useState(() =>
    at === undefined ? 0 : at + (question ? 940 : 620)
  )
  const [waiting, setWaiting] = useState(() => until > 0 && until > Date.now())
  useEffect(() => {
    if (!waiting) return
    const id = setTimeout(
      () => setWaiting(false),
      Math.max(0, until - Date.now())
    )
    return () => clearTimeout(id)
  }, [waiting, until])
  if (!waiting || reduced) return children
  const status = <TileStatus label={label ?? topic(question ?? "")} />
  if (!reserve) return status
  return (
    <div className="scan-reserve">
      <div inert aria-hidden="true">
        {children}
      </div>
      {status}
    </div>
  )
}

export function ListingPhoto(props: ImageProps) {
  const [ready, setReady] = useState(false)
  return (
    <>
      {!ready && (
        <div className="photo-scan">
          <TileField />
        </div>
      )}
      <Image
        {...props}
        unoptimized={
          props.unoptimized ||
          (typeof props.src === "string" &&
            props.src.startsWith("/api/listings/"))
        }
        onLoad={() => setReady(true)}
        onError={() => setReady(true)}
      />
    </>
  )
}
