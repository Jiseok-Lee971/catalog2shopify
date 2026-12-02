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
  weight: ["500", "600", "700"],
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
  title: "CatalogToCSV — Convert Wholesale PDF Catalogs to Shopify CSV",
  description:
    "Stop retyping supplier PDF price sheets into spreadsheets. Upload any wholesale PDF to extract products, variants, and retail markups into an official Shopify CSV in seconds.",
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
    title: "CatalogToCSV — Convert Wholesale PDF Catalogs to Shopify CSV",
    description:
      "Upload any wholesale supplier PDF catalog and export a clean, official 17-column Shopify CSV in seconds. Free 5-product preview, $5.99 one-time export, no subscription.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CatalogToCSV — Wholesale PDF to Shopify CSV",
    description:
      "Convert messy supplier PDF catalogs into official Shopify CSVs in seconds. No login, no subscription ($5.99/file).",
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
      <body className="min-h-screen bg-[#F5F2EB] text-[#1A1917] antialiased selection:bg-[#1E4D3B]/15 selection:text-[#1E4D3B]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
