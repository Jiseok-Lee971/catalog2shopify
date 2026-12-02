import type { CatalogExtraction, ProductData, VariantData } from "./schema";

export const SHOPIFY_CSV_HEADERS = [
  "Title",
  "URL handle",
  "Description",
  "Vendor",
  "Type",
  "Tags",
  "Status",
  "Option1 name",
  "Option1 value",
  "Option2 name",
  "Option2 value",
  "SKU",
  "Price",
  "Compare-at price",
  "Cost per item",
  "Barcode",
  "Weight value (grams)",
] as const;

export interface ShopifyCsvOptions {
  markupMultiplier?: number;
  status?: "draft" | "active" | "archived";
}

/**
 * Escapes a single CSV field according to RFC 4180.
 * Wraps in double quotes if it contains commas, quotes, CR, or LF,
 * and doubles any embedded double-quote characters.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  if (
    str.includes(",") ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r")
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Normalizes a Shopify URL handle to lowercase ASCII letters, digits, and hyphens.
 */
export function sanitizeHandle(raw: string, fallbackIndex: number): string {
  const cleaned = raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return cleaned.length > 0 ? cleaned : `product-${fallbackIndex + 1}`;
}

/**
 * Computes the Shopify retail Price using MSRP if available,
 * otherwise wholesalePrice * markupMultiplier, rounded to 2 decimal places.
 */
export function computeRetailPrice(
  variant: Pick<VariantData, "msrpPrice" | "wholesalePrice">,
  markupMultiplier: number
): string {
  if (
    typeof variant.msrpPrice === "number" &&
    Number.isFinite(variant.msrpPrice)
  ) {
    return variant.msrpPrice.toFixed(2);
  }
  if (
    typeof variant.wholesalePrice === "number" &&
    Number.isFinite(variant.wholesalePrice)
  ) {
    return (variant.wholesalePrice * markupMultiplier).toFixed(2);
  }
  return "";
}

function formatOptionalDecimal(value: number | null | undefined): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value.toFixed(2);
  }
  return "";
}

function formatOptionalWeight(value: number | null | undefined): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  }
  return "";
}

function normalizeString(value: string | null | undefined): string {
  return value ? value.trim() : "";
}

/**
 * Converts structured CatalogExtraction JSON into a Shopify-compliant CSV string
 * with UTF-8 BOM (\uFEFF) for Excel & Shopify import compatibility.
 */
export function convertToShopifyCsv(
  catalog: CatalogExtraction,
  options: ShopifyCsvOptions = {}
): string {
  const markupMultiplier =
    typeof options.markupMultiplier === "number" &&
    Number.isFinite(options.markupMultiplier) &&
    options.markupMultiplier > 0
      ? options.markupMultiplier
      : 2.0;

  const status = options.status ?? "draft";

  const rows: string[][] = [[...SHOPIFY_CSV_HEADERS]];
  const usedHandles = new Set<string>();

  catalog.products.forEach((product: ProductData, productIndex: number) => {
    const baseHandle = sanitizeHandle(
      product.handle || product.title,
      productIndex
    );
    let uniqueHandle = baseHandle;
    let suffix = 2;
    while (usedHandles.has(uniqueHandle)) {
      uniqueHandle = `${baseHandle}-${suffix}`;
      suffix += 1;
    }
    usedHandles.add(uniqueHandle);

    const variants: VariantData[] =
      product.variants && product.variants.length > 0
        ? product.variants
        : [
            {
              sku: null,
              option1Name: null,
              option1Value: null,
              option2Name: null,
              option2Value: null,
              wholesalePrice: null,
              msrpPrice: null,
              barcode: null,
              weightGrams: null,
            },
          ];

    const hasExplicitOptions = variants.some(
      (v) =>
        normalizeString(v.option1Name).length > 0 ||
        normalizeString(v.option1Value).length > 0 ||
        normalizeString(v.option2Name).length > 0 ||
        normalizeString(v.option2Value).length > 0
    );

    const firstOption1Name =
      variants.map((v) => normalizeString(v.option1Name)).find(Boolean) ?? "";
    const firstOption2Name =
      variants.map((v) => normalizeString(v.option2Name)).find(Boolean) ?? "";

    const formattedTags = (product.tags ?? [])
      .map((t) => t.trim())
      .filter(Boolean)
      .join(", ");

    variants.forEach((variant, variantIndex) => {
      const isFirstRow = variantIndex === 0;

      let option1Name = "";
      let option1Value = "";
      let option2Name = "";
      let option2Value = "";

      if (!hasExplicitOptions && variants.length === 1) {
        // Single product with no variants: Shopify requires Title / Default Title
        option1Name = "Title";
        option1Value = "Default Title";
      } else {
        const resolvedOpt1Name =
          normalizeString(variant.option1Name) || firstOption1Name || "Option";
        const resolvedOpt1Value =
          normalizeString(variant.option1Value) || `Variant ${variantIndex + 1}`;
        const resolvedOpt2Name =
          normalizeString(variant.option2Name) || firstOption2Name;
        const resolvedOpt2Value = normalizeString(variant.option2Value);

        option1Name = isFirstRow ? resolvedOpt1Name : "";
        option1Value = resolvedOpt1Value;
        option2Name = isFirstRow && resolvedOpt2Name ? resolvedOpt2Name : "";
        option2Value = resolvedOpt2Value;
      }

      const row = [
        isFirstRow ? normalizeString(product.title) : "",
        uniqueHandle,
        isFirstRow ? normalizeString(product.descriptionHtml) : "",
        isFirstRow ? normalizeString(product.vendor) : "",
        isFirstRow ? normalizeString(product.productType) : "",
        isFirstRow ? formattedTags : "",
        isFirstRow ? status : "",
        option1Name,
        option1Value,
        option2Name,
        option2Value,
        normalizeString(variant.sku),
        computeRetailPrice(variant, markupMultiplier),
        "", // Compare-at price
        formatOptionalDecimal(variant.wholesalePrice),
        normalizeString(variant.barcode),
        formatOptionalWeight(variant.weightGrams),
      ];

      rows.push(row);
    });
  });

  const csvBody = rows
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
    .join("\r\n");

  return `\uFEFF${csvBody}`;
}
