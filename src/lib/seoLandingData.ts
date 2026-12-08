import type {
  EditableCatalogExtraction,
  ExportPlatform,
  ShopifyCsvOptions,
} from "./toShopifyCsv";

/**
 * A worked example for one document type: an excerpt as the supplier prints
 * it, what the extractor reads from it, and the CSV rows our own converter
 * writes from that (computed at render time, so it can't drift from the code).
 */
export interface LandingExample {
  heading: string;
  intro: string;
  /** Plain-text excerpt, one printed line per entry. */
  sourceLines: string[];
  catalog: EditableCatalogExtraction;
  options: ShopifyCsvOptions;
  /** Which CSV columns to show, by header name. */
  columns: string[];
  notes: string[];
}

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
  example: LandingExample;
  /** Slugs from GUIDES that go deeper on this document type. */
  relatedGuides: string[];
  /** Last substantive content change, for the sitemap. */
  updatedAt: string;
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
      {
        q: "What if my price list has no MSRP column?",
        a: "Then Compare-at price stays blank and Price is your cost times the markup you choose (2.0x unless you change it), with a .99, .95 or whole-number ending if you pick one.",
      },
      {
        q: "Does it handle price lists that run to dozens of pages?",
        a: "Yes, up to 25 MB. Your browser splits the PDF into small page groups, every group is read, and the results come back as one CSV with variants grouped across pages.",
      },
    ],
    example: {
      heading: "One price-list line, start to finish",
      intro:
        "Here is a typical entry from a supplier price sheet, with two colors and a quantity break, and the Shopify rows CatalogToCSV writes for it at a 2.5x markup with .99 endings and the MSRP as compare-at price.",
      sourceLines: [
        "CERAMIC POUR-OVER DRIPPER  ·  Matte stoneware, fits #2 filters, 4-cup",
        "Item #     Color      UPC            1–23 pcs   24+ pcs   MSRP",
        "004812-W   White      012345678905   $14.25     $12.00    $42.00",
        "004812-C   Charcoal   012345678912   $14.25     $12.00    $42.00",
      ],
      catalog: {
        currency: "USD",
        products: [
          {
            title: "Ceramic Pour-Over Dripper",
            handle: "ceramic-pour-over-dripper",
            descriptionHtml:
              "<p>Matte stoneware pour-over dripper.</p><ul><li>Fits #2 filters</li><li>Brews up to 4 cups</li></ul>",
            vendor: null,
            productType: "Coffee Brewers",
            tags: ["coffee", "pour-over", "stoneware"],
            variants: [
              {
                sku: "004812-W",
                option1Name: "Color",
                option1Value: "White",
                option2Name: null,
                option2Value: null,
                wholesalePrice: 14.25,
                msrpPrice: 42,
                barcode: "012345678905",
                weightGrams: null,
              },
              {
                sku: "004812-C",
                option1Name: "Color",
                option1Value: "Charcoal",
                option2Name: null,
                option2Value: null,
                wholesalePrice: 14.25,
                msrpPrice: 42,
                barcode: "012345678912",
                weightGrams: null,
              },
            ],
          },
        ],
      },
      options: {
        markupMultiplier: 2.5,
        priceRounding: "99",
        compareAtMode: "msrp_compare",
      },
      columns: [
        "Title",
        "URL handle",
        "Option1 name",
        "Option1 value",
        "SKU",
        "Price",
        "Compare-at price",
        "Cost per item",
        "Barcode",
        "Status",
      ],
      notes: [
        "Cost per item is $14.25, the 1–23 pcs price. The 24+ bulk price is ignored, so your margins aren't overstated.",
        "Price is $14.25 × 2.5 = $35.63, moved to a .99 ending: $35.99. The printed $42.00 MSRP becomes the compare-at price.",
        "Both colors share one URL handle, so Shopify imports one product with two variants. Title and Status sit on the first row only, as Shopify's template expects.",
        "Item numbers and UPCs are written as text, so 004812-W and 012345678905 keep their leading zeros.",
      ],
    },
    relatedGuides: [
      "shopify-csv-barcode-leading-zeros",
      "wholesale-line-sheet-to-shopify",
    ],
    updatedAt: "2026-12-08",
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
      {
        q: "Where do the product descriptions come from?",
        a: "From the copy printed next to each style, such as fabric, fit and care. Only what the lookbook states is summarized, as plain paragraphs and bullet lists that Shopify displays cleanly.",
      },
      {
        q: "Are the lookbook photos included in the CSV?",
        a: "No. The CSV carries titles, descriptions, options, prices and tags but no image URLs, so you add photos to each draft product in Shopify.",
      },
    ],
    example: {
      heading: "From a lookbook caption to six variants",
      intro:
        "Lookbooks rarely print a table. Colors and sizes sit in a caption under the photo. This is one such caption and the Shopify rows CatalogToCSV writes for it, with the seasonal tags 'FW26, New Arrival' added to every product.",
      sourceLines: [
        "FALL/WINTER 2026  ·  page 14",
        "LINEN WRAP DRESS",
        "Relaxed fit, tie waist, 100% European linen",
        "Sage · Oat        S · M · L",
        "WHSL $38.00     MSRP $95.00",
      ],
      catalog: {
        currency: "USD",
        products: [
          {
            title: "Linen Wrap Dress",
            handle: "linen-wrap-dress",
            descriptionHtml:
              "<p>Relaxed-fit wrap dress with a tie waist.</p><ul><li>100% European linen</li></ul>",
            vendor: null,
            productType: "Dresses",
            tags: ["dress", "linen", "womenswear"],
            variants: ["Sage", "Oat"].flatMap((color) =>
              ["S", "M", "L"].map((size) => ({
                sku: null,
                option1Name: "Color",
                option1Value: color,
                option2Name: "Size",
                option2Value: size,
                wholesalePrice: 38,
                msrpPrice: 95,
                barcode: null,
                weightGrams: null,
              }))
            ),
          },
        ],
      },
      options: { extraTags: "FW26, New Arrival" },
      columns: [
        "Title",
        "URL handle",
        "Option1 name",
        "Option1 value",
        "Option2 name",
        "Option2 value",
        "SKU",
        "Price",
        "Cost per item",
        "Tags",
      ],
      notes: [
        "Two colors times three sizes become six variant rows under one URL handle: one product in Shopify, not six.",
        "The option names Color and Size appear on the first row only, the way Shopify's import template expects.",
        "No SKUs are printed in the caption, so the SKU column stays empty instead of being filled with invented codes.",
        "Because an MSRP is printed, it is used as the price. The wholesale $38.00 goes into Cost per item.",
      ],
    },
    relatedGuides: ["wholesale-line-sheet-to-shopify", "shopify-csv-variants"],
    updatedAt: "2026-12-08",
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
      "Strips out shipping fees and invoice clutter, groups variants, and builds a Shopify-ready CSV.",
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
      {
        q: "Does it set my stock levels from the quantities on the invoice?",
        a: "No. The CSV creates the products and variants but has no inventory columns, so receive the stock in Shopify after importing.",
      },
      {
        q: "Can I use a packing list or purchase order instead of an invoice?",
        a: "Yes. Any supplier document that lists items with codes works the same way. If a packing list has no prices, you still get the products and variants, with the price columns left blank.",
      },
    ],
    example: {
      heading: "What happens to each line of an invoice",
      intro:
        "An invoice mixes merchandise with charges and totals. Here is a short one and the Shopify rows CatalogToCSV writes from it, at the default 2.0x markup with .99 endings.",
      sourceLines: [
        "INVOICE INV-30418                              Terms: Net 30",
        "Qty   Item        Description                      Unit      Amount",
        "12    JKT-401-S   Waxed Field Jacket, Olive, S     $62.00    $744.00",
        "12    JKT-401-M   Waxed Field Jacket, Olive, M     $62.00    $744.00",
        " 6    JKT-401-L   Waxed Field Jacket, Olive, L     $62.00    $372.00",
        " 1    FRT         Freight, LTL                               $85.00",
        "                  Subtotal                                 $1,945.00",
      ],
      catalog: {
        currency: "USD",
        products: [
          {
            title: "Waxed Field Jacket",
            handle: "waxed-field-jacket",
            descriptionHtml: "<p>Waxed field jacket in olive.</p>",
            vendor: null,
            productType: "Jackets",
            tags: ["jacket", "outerwear", "waxed cotton"],
            variants: ["S", "M", "L"].map((size) => ({
              sku: `JKT-401-${size}`,
              option1Name: "Color",
              option1Value: "Olive",
              option2Name: "Size",
              option2Value: size,
              wholesalePrice: 62,
              msrpPrice: null,
              barcode: null,
              weightGrams: null,
            })),
          },
        ],
      },
      options: { markupMultiplier: 2, priceRounding: "99" },
      columns: [
        "Title",
        "URL handle",
        "Option1 name",
        "Option1 value",
        "Option2 name",
        "Option2 value",
        "SKU",
        "Price",
        "Cost per item",
        "Status",
      ],
      notes: [
        "The freight line, the subtotal and the Net 30 terms aren't merchandise, so none of them becomes a product.",
        "Three size lines of the same jacket become one product with three variants, each keeping its own item code as the SKU.",
        "Cost per item is the $62.00 unit price. Price is $62.00 × 2.0 = $124.00, moved to a .99 ending: $123.99.",
        "The quantities ordered (12, 12, 6) aren't written to the CSV, so set stock levels in Shopify after importing.",
      ],
    },
    relatedGuides: ["shopify-csv-variants", "shopify-csv-barcode-leading-zeros"],
    updatedAt: "2026-12-08",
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
      {
        q: "What happens to products that come in only one size?",
        a: "They are written as a single 'simple' product row. Only items with options get a variable parent and variation rows.",
      },
      {
        q: "Will GTINs and SKUs keep their leading zeros?",
        a: "Yes, in the file we write: codes are kept as text exactly as printed. Import the CSV as downloaded, because opening and re-saving it in Excel can strip the zeros.",
      },
    ],
    example: {
      heading: "A variable product, row by row",
      intro:
        "WooCommerce imports variants as a parent row plus one row per variation. Here is a two-size item from a supplier price list and the rows CatalogToCSV writes, at a 2.0x markup with .99 endings and Sale Mode on.",
      sourceLines: [
        "BAMBOO CUTTING BOARD  ·  End-grain, food-safe oil finish",
        "SKU     Size                GTIN            Wholesale   MSRP",
        "BCB-S   Small, 30 × 20 cm   0810001234560   $9.50       $24.00",
        "BCB-L   Large, 45 × 30 cm   0810001234577   $14.00      $36.00",
      ],
      catalog: {
        currency: "USD",
        products: [
          {
            title: "Bamboo Cutting Board",
            handle: "bamboo-cutting-board",
            descriptionHtml:
              "<p>End-grain bamboo cutting board with a food-safe oil finish.</p><ul><li>Small: 30 × 20 cm</li><li>Large: 45 × 30 cm</li></ul>",
            vendor: null,
            productType: "Cutting Boards",
            tags: ["kitchen", "bamboo", "cutting board"],
            variants: [
              {
                sku: "BCB-S",
                option1Name: "Size",
                option1Value: "Small",
                option2Name: null,
                option2Value: null,
                wholesalePrice: 9.5,
                msrpPrice: 24,
                barcode: "0810001234560",
                weightGrams: null,
              },
              {
                sku: "BCB-L",
                option1Name: "Size",
                option1Value: "Large",
                option2Name: null,
                option2Value: null,
                wholesalePrice: 14,
                msrpPrice: 36,
                barcode: "0810001234577",
                weightGrams: null,
              },
            ],
          },
        ],
      },
      options: {
        markupMultiplier: 2,
        priceRounding: "99",
        compareAtMode: "msrp_compare",
      },
      columns: [
        "Type",
        "SKU",
        "GTIN, UPC, EAN, or ISBN",
        "Name",
        "Published",
        "Regular price",
        "Sale price",
        "Parent",
        "Attribute 1 name",
        "Attribute 1 value(s)",
      ],
      notes: [
        "Suppliers don't print a parent SKU, so one is generated from the product name and each variation points to it in the Parent column.",
        "With Sale Mode on, the printed MSRP goes into Regular price and your marked-up price into Sale price: $9.50 × 2.0 = $19.00, moved to $18.99.",
        "Published is -1, which WooCommerce's importer reads as Draft.",
        "The GTINs are written as text, so 0810001234560 keeps its leading zero.",
      ],
    },
    relatedGuides: ["shopify-csv-barcode-leading-zeros"],
    updatedAt: "2026-12-08",
  },
};
