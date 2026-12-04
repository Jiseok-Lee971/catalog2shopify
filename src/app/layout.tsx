import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { GA_ID } from "@/lib/analytics";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexSerif = IBM_Plex_Serif({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-serif",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.catalogtocsv.com"),
  title: "CatalogToCSV — Turn Wholesale PDFs into Shopify-Ready CSVs",
  description:
    "Group variants, keep SKUs intact, and preview up to 5 products free. Full Shopify-ready CSV export for $5.99 per file with no subscription.",
  keywords: [
    "wholesale PDF to Shopify CSV",
    "PDF catalog to Shopify",
    "supplier price list to CSV",
    "Shopify CSV converter",
    "convert PDF to Shopify products",
  ],
  alternates: {
    canonical: "https://www.catalogtocsv.com",
  },
  openGraph: {
    type: "website",
    url: "https://www.catalogtocsv.com",
    siteName: "CatalogToCSV",
    title: "CatalogToCSV — Turn Wholesale PDFs into Shopify-Ready CSVs",
    description:
      "Group variants, keep SKUs intact, and preview up to 5 products free. Full CSV $5.99 per file, no subscription.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CatalogToCSV — Wholesale PDF to Shopify CSV",
    description:
      "Turn wholesale PDFs into Shopify-ready CSVs. Free preview of up to 5 products, $5.99 per file, no subscription.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexSerif.variable} ${plexMono.variable}`}
    >
      <body className="min-h-screen bg-[#FAF8F4] text-[#16181A] antialiased selection:bg-[#17483A]/15 selection:text-[#17483A]">
        {children}
        <Analytics />
      </body>
      {GA_ID ? <GoogleAnalytics gaId={GA_ID} /> : null}
    </html>
  );
}
