import type { MetadataRoute } from "next";
import { GUIDES, SITE_URL } from "@/lib/guides";
import { SEO_LANDING_PAGES } from "@/lib/seoLandingData";

// Real last-changed dates, not the request time: Google ignores lastmod on a
// site where it is always "now". Update a date when that page's content changes.
const HOME_UPDATED = "2026-12-04";
const CHECKER_UPDATED = "2026-12-08";
// Match the "Last updated" date shown on each legal page.
const LEGAL_UPDATED: Record<string, string> = {
  terms: "2026-12-03",
  privacy: "2026-12-04",
  refund: "2026-12-03",
};

const LANDING_PRIORITY: Record<string, number> = {
  "pdf-price-list-to-shopify": 0.9,
  "lookbook-pdf-to-shopify": 0.9,
  "invoice-pdf-to-shopify-csv": 0.85,
  "pdf-to-woocommerce-csv": 0.9,
};

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date(HOME_UPDATED),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...Object.entries(LANDING_PRIORITY).map(([slug, priority]) => ({
      url: `${SITE_URL}/${slug}`,
      lastModified: new Date(SEO_LANDING_PAGES[slug].updatedAt),
      changeFrequency: "weekly" as const,
      priority,
    })),
    {
      url: `${SITE_URL}/shopify-csv-checker`,
      lastModified: new Date(CHECKER_UPDATED),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    ...GUIDES.map((guide) => ({
      url: `${SITE_URL}/guides/${guide.slug}`,
      lastModified: new Date(guide.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...Object.entries(LEGAL_UPDATED).map(([slug, updated]) => ({
      url: `${SITE_URL}/${slug}`,
      lastModified: new Date(updated),
      changeFrequency: "monthly" as const,
      priority: 0.3,
    })),
  ];
}
