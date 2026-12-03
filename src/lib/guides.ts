export interface GuideMeta {
  slug: string;
  /** Page heading and <title>. */
  title: string;
  /** Short label for footer and related-guide links. */
  label: string;
  description: string;
  publishedAt: string;
  updatedAt: string;
}

export const GUIDES: GuideMeta[] = [
  {
    slug: "wholesale-line-sheet-to-shopify",
    title: "How to add products from a wholesale line sheet to Shopify",
    label: "Line sheet to Shopify",
    description:
      "Which line sheet fields go in which Shopify CSV columns, how to handle tiered pricing and order terms, and what to check before you publish.",
    publishedAt: "2026-12-04",
    updatedAt: "2026-12-04",
  },
  {
    slug: "shopify-csv-variants",
    title: "How to import product variants with a Shopify CSV",
    label: "Variants in a Shopify CSV",
    description:
      "How Shopify turns CSV rows into one product with sizes and colors, with an example file and the mistakes that split or duplicate variants.",
    publishedAt: "2026-12-04",
    updatedAt: "2026-12-04",
  },
  {
    slug: "shopify-csv-barcode-leading-zeros",
    title: "Why barcodes lose their leading zeros in a Shopify CSV",
    label: "Barcodes losing leading zeros",
    description:
      "Excel turns UPCs like 007410091201 into 7410091201 or 7.4101E+11. How to spot it, and how to edit a product CSV without breaking barcodes.",
    publishedAt: "2026-12-04",
    updatedAt: "2026-12-04",
  },
];

export const SITE_URL = "https://www.catalogtocsv.com";

export function getGuide(slug: string): GuideMeta {
  const guide = GUIDES.find((g) => g.slug === slug);
  if (!guide) throw new Error(`Unknown guide: ${slug}`);
  return guide;
}

export function guideUrl(slug: string): string {
  return `${SITE_URL}/guides/${slug}`;
}
