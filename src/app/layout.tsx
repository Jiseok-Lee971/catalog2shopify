import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.catalogtocsv.com"),
  title: "CatalogToCSV — Turn Wholesale PDFs into Shopify-Ready CSVs",
  description:
    "Group variants, keep SKUs intact, and preview your first 5 products free. Full Shopify-ready CSV export for $5.99 per file with no subscription.",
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
      "Group variants, keep SKUs intact, and preview your first 5 products free. Full CSV $5.99 per file · No subscription.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CatalogToCSV — Wholesale PDF to Shopify CSV",
    description:
      "Turn wholesale PDFs into Shopify-ready CSVs. Free 5-product preview, $5.99 per file, no subscription.",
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
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#F7F3EA] text-[#191815] antialiased selection:bg-[#1A4735]/15 selection:text-[#1A4735]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
