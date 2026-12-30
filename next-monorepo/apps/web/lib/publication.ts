import type { Offer } from "./reach"
import type { Ad } from "./seller"

export type Published = Ad & { live: true; version: number }
export type Publication = {
  draft: string
  version: number
  active: boolean
  id: string
  removed?: boolean
}
export type Catalogue = {
  listings: Published[]
  mine: Publication[]
  incoming?: Record<string, number>
  offers?: Offer[]
  suspended?: boolean
  // Open report count. Present only for moderators.
  reports?: number
}
export type Enquiry = {
  id: string
  email: string
  message: string
  created: string
}
export const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
export function publicId(id: string, rental: boolean) {
  return (rental ? "rent-live-" : "live-") + id
}
export function listingId(key: string) {
  const value = key.replace(/^(?:rent-)?live-/, "")
  return uuid.test(value) && value !== key ? value : null
}
export function listingUrl(key: string) {
  return (
    (key.startsWith("rent-") ? "/?view=kiado&listing=" : "/?home=") +
    encodeURIComponent(key)
  )
}
