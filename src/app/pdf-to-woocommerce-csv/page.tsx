import type { Metadata } from "next";
import SeoLandingTemplate from "@/components/SeoLandingTemplate";
import { SEO_LANDING_PAGES } from "@/lib/seoLandingData";

export const dynamic = "force-dynamic";

const config = SEO_LANDING_PAGES["pdf-to-woocommerce-csv"];

export const metadata: Metadata = {
  title: config.metaTitle,
  description: config.metaDescription,
  keywords: config.keywords,
  alternates: {
    canonical: `https://www.catalogtocsv.com/${config.slug}`,
  },
};

export default function WooCommerceLandingPage() {
  return <SeoLandingTemplate config={config} />;
}
