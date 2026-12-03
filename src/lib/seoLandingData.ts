import type { ExportPlatform } from "./toShopifyCsv";

export interface SeoLandingConfig {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  heroTitle: string;
  heroSubtitle: string;
  defaultPlatform: ExportPlatform;
  eyebrow: string;
  sectionHeading: string;
  highlights: {
    title: string;
    body: string;
  }[];
  faqs: {
    q: string;
    a: string;
  }[];
}

export const SEO_LANDING_PAGES: Record<string, SeoLandingConfig> = {
  "pdf-price-list-to-shopify": {
    slug: "pdf-price-list-to-shopify",
    metaTitle:
      "Convert Supplier PDF Price Lists to Shopify CSV — CatalogToCSV",
    metaDescription:
      "Turn wholesale supplier PDF price sheets with tiered MOQ pricing, SKUs, and UPC barcodes into a clean 17-column Shopify CSV. Free preview of up to 5 products, $5.99 per file.",
    keywords: [
      "supplier PDF price list to Shopify",
      "wholesale price sheet to Shopify CSV",
      "convert PDF price list to Shopify products",
      "B2B price sheet CSV converter",
    ],
    heroTitle: "Turn supplier PDF price lists into Shopify CSVs.",
    heroSubtitle:
      "Extract MOQ tier prices, round retail prices to .99, keep leading-zero SKUs intact, and preview up to 5 products free.",
    defaultPlatform: "shopify",
    eyebrow: "Built for Wholesale Price Sheets",
    sectionHeading: "Why generic PDF-to-Excel converters break on price lists",
    highlights: [
      {
        title: "Picks the right MOQ tier price automatically",
        body: "When a supplier lists '$14.25 (1–23 pcs) / $12.00 (24+ pcs)', CatalogToCSV selects the base minimum-order unit cost ($14.25) instead of accidentally underpricing from bulk tiers.",
      },
      {
        title: "Built-in .99 rounding & MSRP Compare-at rules",
        body: "Apply a 2.0x or 2.5x markup, snap retail prices to .99 or .95 psychological endings, or map supplier MSRPs directly into Shopify's Compare-at price column.",
      },
      {
        title: "Zero lost leading zeros on SKUs & UPCs",
        body: "Opening raw CSVs in Excel strips leading zeros from codes like 0081234500101. CatalogToCSV writes SKUs and barcodes as exact text, so they import into Shopify unchanged as long as you upload the CSV directly instead of re-saving it from Excel.",
      },
    ],
    faqs: [
      {
        q: "Does it fill Shopify's 'Cost per item' column?",
        a: "Yes. Every variant's extracted wholesale unit price is mapped directly into Shopify's official 'Cost per item' column so your profit margin reports work out of the box.",
      },
      {
        q: "Can I edit prices or product titles before importing to Shopify?",
        a: "Yes. Unlocking a file ($5.99 one-time) opens an inline spreadsheet editor right in your browser where you can tweak any title, SKU, option, or retail price and re-download as often as you like in the same browser.",
      },
    ],
  },

  "lookbook-pdf-to-shopify": {
    slug: "lookbook-pdf-to-shopify",
    metaTitle:
      "Convert Wholesale Lookbook & Line Sheet PDFs to Shopify CSV — CatalogToCSV",
    metaDescription:
      "Upload heavy fashion, apparel, and home decor lookbook PDFs up to 25 MB. Automatically group Color × Size variants into an official Shopify CSV.",
    keywords: [
      "lookbook PDF to Shopify",
      "wholesale line sheet to Shopify CSV",
      "fashion catalog PDF to Shopify",
      "apparel line sheet CSV converter",
    ],
    heroTitle: "Turn wholesale lookbooks & line sheets into Shopify CSVs.",
    heroSubtitle:
      "Handles image-heavy lookbooks up to 25 MB, groups Color × Size matrices, and lets you preview up to 5 products free.",
    defaultPlatform: "shopify",
    eyebrow: "Fashion, Apparel & Home Decor Lookbooks",
    sectionHeading: "Designed for visual line sheets up to 25 MB",
    highlights: [
      {
        title: "Up to 25 MB lookbook PDFs supported",
        body: "Seasonal fashion and home decor lookbooks are packed with photography. Your browser splits heavy multi-page PDFs into small page groups before upload, so the whole file never has to go up in one request. Each single page needs to stay under about 3.5 MB; compress very high-resolution scans first.",
      },
      {
        title: "Automatic Color × Size 2D variant grouping",
        body: "Even when colors and sizes are written in prose captions beneath lookbook photos, variants are grouped cleanly under one parent Shopify URL handle.",
      },
      {
        title: "Batch-stamp seasonal tags & brand names",
        body: "Append collection tags like 'FW26, New Arrival' or override the Vendor column across every product in one click before downloading.",
      },
    ],
    faqs: [
      {
        q: "Will products go live on my storefront immediately?",
        a: "No. Every product row defaults to 'draft' status so your team can add storefront photography and review descriptions inside Shopify Admin before publishing.",
      },
      {
        q: "What if a lookbook doesn't list barcodes or weights?",
        a: "They are left blank. The extractor is instructed to return nothing for barcodes, weights, or MSRPs that aren't printed in the PDF rather than guess, and you can review every row in the editor before downloading.",
      },
    ],
  },

  "invoice-pdf-to-shopify-csv": {
    slug: "invoice-pdf-to-shopify-csv",
    metaTitle:
      "Convert Wholesale Invoices & PO PDFs to Shopify CSV — CatalogToCSV",
    metaDescription:
      "Turn supplier invoices, packing lists, and purchase order PDFs into draft Shopify products with variants, SKUs, and unit costs.",
    keywords: [
      "wholesale invoice PDF to Shopify",
      "import supplier invoice to Shopify products",
      "convert PO PDF to Shopify CSV",
      "distributor invoice to CSV",
    ],
    heroTitle: "Turn supplier invoices & POs into draft Shopify products.",
    heroSubtitle:
      "Strips out shipping fees and invoice clutter, groups variants, and builds a Shopify-ready CSV in seconds.",
    defaultPlatform: "shopify",
    eyebrow: "Invoices & Purchase Orders",
    sectionHeading: "Onboard new inventory straight from your supplier invoice",
    highlights: [
      {
        title: "Ignores shipping charges, taxes & payment terms",
        body: "Freight lines, VAT subtotals, Net-30 notes, and bank wire instructions are filtered out automatically so only real merchandise becomes products.",
      },
      {
        title: "Groups size & color lines bought on the same PO",
        body: "If your invoice lists 5 sizes of the same jacket as separate line items, CatalogToCSV merges them into one parent product with 5 clean variants.",
      },
      {
        title: "Inline review & row deletion included",
        body: "Need to remove a display rack or sample item from the invoice? Delete unwanted rows right in the unlocked browser editor before exporting.",
      },
    ],
    faqs: [
      {
        q: "Are my supplier invoices stored on your servers?",
        a: "No. Uploaded PDFs are processed in memory and are not saved on our servers. Their pages are sent to Google's Gemini API only to extract product data. If you pay, your Polar receipt keeps the file name and a fingerprint of the file so the payment unlocks only that PDF.",
      },
      {
        q: "Does it require installing a Shopify app or granting Admin access?",
        a: "No login and no Shopify app permissions are required. You download a standard official CSV and import it yourself under Shopify Admin → Products → Import.",
      },
    ],
  },

  "pdf-to-woocommerce-csv": {
    slug: "pdf-to-woocommerce-csv",
    metaTitle:
      "Convert Wholesale PDF Catalogs to WooCommerce CSV — CatalogToCSV",
    metaDescription:
      "Turn supplier PDF catalogs and price lists into official WooCommerce Product CSVs with variable parents, child variations, SKUs, and GTINs.",
    keywords: [
      "wholesale PDF to WooCommerce CSV",
      "convert PDF catalog to WooCommerce products",
      "WooCommerce variable product CSV generator",
      "supplier PDF to WordPress WooCommerce",
    ],
    heroTitle: "Turn wholesale PDFs into WooCommerce-ready CSVs.",
    heroSubtitle:
      "Generates native simple, variable, and child variation rows for WooCommerce's built-in CSV importer.",
    defaultPlatform: "woocommerce",
    eyebrow: "Native WordPress & WooCommerce Support",
    sectionHeading: "Formatted for WooCommerce's built-in Product CSV Importer",
    highlights: [
      {
        title: "Automatic parent 'variable' + child 'variation' rows",
        body: "WooCommerce requires a parent variable row linked via Parent SKU to each child variation row with Attribute 1 & 2 columns. We build that exact hierarchy automatically.",
      },
      {
        title: "Supports Regular price & Sale price columns",
        body: "Switch on Sale Mode to map your marked-up wholesale price into 'Sale price' and the supplier's MSRP into 'Regular price' automatically.",
      },
      {
        title: "Export both WooCommerce & Shopify CSVs from one unlock",
        body: "Manage multiple stores or client sites? One $5.99 unlock lets you edit inline and download both WooCommerce and Shopify CSV formats at no extra cost.",
      },
    ],
    faqs: [
      {
        q: "Do I need a paid WooCommerce import plugin?",
        a: "No. The exported CSV matches the official schema of WooCommerce's free built-in importer (Products → All Products → Import).",
      },
      {
        q: "Are imported WooCommerce products set to Draft first?",
        a: "Yes. Published is set to -1 (Draft) by default so you can inspect variations and attach product images inside WordPress before publishing.",
      },
    ],
  },
};
