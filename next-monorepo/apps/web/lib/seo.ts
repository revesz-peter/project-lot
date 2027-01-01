import type { Metadata } from "next"
import { address, homePhoto, type Home } from "./homes"
import { listingUrl } from "./publication"

export const site = process.env.SITE_URL ?? "https://ingatlan1.vercel.app"

// Search engines stay out until the owner opens the site with SITE_INDEXED=1.
export const indexed = process.env.SITE_INDEXED === "1"

export function robots(index: boolean): Metadata["robots"] {
  return index && indexed
    ? {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, "max-image-preview": "large" },
      }
    : { index: false, follow: indexed }
}

const tracking = /^(utm_.*|fbclid|gclid|msclkid|ref)$/
// The one address for each public view. Anything personal, filtered or
// unavailable has none and stays out of search results.
export function canonical(params: URLSearchParams, home?: Home) {
  if (params.has("home") || params.has("listing"))
    return home?.liveVersion ? listingUrl(home.id) : undefined
  const keys = [...params.keys()].filter((key) => !tracking.test(key))
  const view = params.get("view")
  if (!keys.length) return "/"
  if (keys.every((key) => key === "view" || key === "all")) {
    if (view === "kereses") return "/?view=kereses&all=1"
    if (keys.length === 1 && ["kiado", "elado", "terkep"].includes(view ?? ""))
      return "/?view=" + view
  }
}

// Listings contain text from users. Escaping "<" keeps it out of the markup.
export const jsonLd = (data: object) => ({
  __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(
    /</g,
    "\\u003c"
  ),
})
export const siteData = {
  "@graph": [
    {
      "@type": "Organization",
      "@id": site + "/#organization",
      name: "ingatlan1",
      url: site,
    },
    {
      "@type": "WebSite",
      "@id": site + "/#website",
      name: "ingatlan1",
      url: site,
      inLanguage: ["hu", "en"],
      publisher: { "@id": site + "/#organization" },
    },
  ],
}
export function breadcrumbs(items: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: new URL(path, site).href,
    })),
  }
}
export function listingData(home: Home, title: string, description: string) {
  const url = site + listingUrl(home.id)
  return {
    "@type": "RealEstateListing",
    "@id": url,
    url,
    name: title,
    description,
    image:
      home.photos.length || home.uploaded?.length
        ? new URL(homePhoto(home, 0), site).href
        : undefined,
    mainEntity: {
      "@type": home.kind === "Ház" ? "House" : "Apartment",
      name: address(home),
      numberOfRooms: home.rooms,
      floorSize: {
        "@type": "QuantitativeValue",
        value: home.size,
        unitCode: "MTK",
      },
      address: {
        "@type": "PostalAddress",
        addressCountry: "HU",
        addressLocality: home.city,
        addressRegion: home.district ? home.district + " kerület" : undefined,
      },
    },
    offers: {
      "@type": "Offer",
      price: Math.round(home.price * 1e6),
      priceCurrency: "HUF",
      availability: "https://schema.org/InStock",
      businessFunction: home.lease
        ? "http://purl.org/goodrelations/v1#LeaseOut"
        : "http://purl.org/goodrelations/v1#Sell",
      url,
    },
  }
}
