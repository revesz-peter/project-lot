"use client"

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
const fallback: Tag[] = [
  { icon: MapPin, text: "Környék" },
  { icon: Wallet, text: "Négyzetméterár" },
  { icon: Ruler, text: "Alapterület" },
  { icon: House, text: "Ingatlantípus" },
]
function searchTags(filters: Filters) {
  const criteria = labels(filters).map(([key, text]) => ({
    text,
    icon: icons[key] ?? ScanSearch,
  }))
  return [
    ...criteria,
    ...fallback.filter((tag) => !criteria.some((c) => c.icon === tag.icon)),
  ].slice(0, 4)
}

// One repeating strip extends a full pattern past the right edge for a seamless loop.
function TileField({ tags }: { tags?: Tag[] }) {
  return (
    <div className="tile-field" aria-hidden="true">
      <div className="tile-stream" />
      {tags?.map(({ icon: Icon, text }, i) => (
        <span className="tile-marker" key={i}>
          <span>
            <Icon size={16} />
            {text}
          </span>
        </span>
      ))}
    </div>
  )
}

export function SearchScan({
  filters,
  skip,
}: {
  filters: Filters
  skip: () => void
}) {
  return (
    <section className="search-scan" aria-label="Keresés folyamatban">
      <div className="scan-heading">
        <h1 role="status">
          <Orb size={30} loading />
          Átnézem a hirdetéseket…
        </h1>
        <button className="inline" type="button" onClick={skip}>
          Kihagyás <ArrowRight />
        </button>
      </div>
      <TileField tags={searchTags(filters)} />
    </section>
  )
}

export function TileStatus({ label }: { label: string }) {
  return (
    <div className="tile-status" role="status">
      <TileField />
      <span>{label}</span>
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
  if (/kiemel|hirdes/.test(q)) return "Kiemelési lehetőségek"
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
        onLoad={() => setReady(true)}
        onError={() => setReady(true)}
      />
    </>
  )
}
