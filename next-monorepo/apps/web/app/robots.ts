import type { MetadataRoute } from "next"
import { site } from "@/lib/seo"

// Photos live under /api/listings and stay crawlable. Private views rely on
// noindex, which crawlers can only see on pages they may open.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/listings/"],
      disallow: ["/api/", "/auth/"],
    },
    sitemap: site + "/sitemap.xml",
  }
}
