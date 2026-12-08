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

export const WOOCOMMERCE_CSV_HEADERS = [
  "Type",
  "SKU",
  "GTIN, UPC, EAN, or ISBN",
  "Name",
  "Published",
  "Description",
  "Regular price",
  "Sale price",
  "Categories",
  "Tags",
  "Weight (g)",
  "Parent",
  "Attribute 1 name",
  "Attribute 1 value(s)",
  "Attribute 1 visible",
  "Attribute 1 global",
  "Attribute 2 name",
  "Attribute 2 value(s)",
  "Attribute 2 visible",
  "Attribute 2 global",
] as const;

export type PriceRoundingMode = "none" | "99" | "95" | "whole";
export type CompareAtMode = "none" | "msrp_compare";
export type ExportPlatform = "shopify" | "woocommerce";

export interface EditableVariantData extends VariantData {
  /** Optional user-edited retail price override in the post-unlock editor */
  customRetailPrice?: number | null;
}

export interface EditableProductData extends Omit<ProductData, "variants"> {
  variants: EditableVariantData[];
}

export interface EditableCatalogExtraction
  extends Omit<CatalogExtraction, "products"> {
  products: EditableProductData[];
}

export interface ShopifyCsvOptions {
  markupMultiplier?: number;
  status?: "draft" | "active" | "archived";
  priceRounding?: PriceRoundingMode;
  compareAtMode?: CompareAtMode;
  vendorOverride?: string;
  extraTags?: string;
  currency?: string;
}

/**
 * Escapes a single CSV field according to RFC 4180.
 */
export function escapeCsvCell(
  value: string | number | null | undefined
): string {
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
 * Applies psychological price rounding (.99, .95, whole number, or 100-unit for KRW/JPY).
 */
export function applyPriceRounding(
  rawPrice: number,
  rounding: PriceRoundingMode = "none",
  currency = "USD"
): number {
  if (!Number.isFinite(rawPrice) || rawPrice <= 0) return rawPrice;
  if (rounding === "none") return rawPrice;

  const upper = currency.toUpperCase();
  const isZeroDecimal = upper === "KRW" || upper === "JPY";

  if (isZeroDecimal) {
    if (rounding === "whole") {
      return Math.max(100, Math.round(rawPrice / 100) * 100);
    }
    // Psychological 900-won / 90-yen style or clean integer
    if (rounding === "99" || rounding === "95") {
      if (upper === "KRW" && rawPrice >= 1000) {
        return Math.max(900, Math.round((rawPrice - 900) / 1000) * 1000 + 900);
      }
      return Math.round(rawPrice);
    }
    return Math.round(rawPrice);
  }

  if (rounding === "99") {
    return Math.max(0.99, Math.round(rawPrice - 0.99) + 0.99);
  }
  if (rounding === "95") {
    return Math.max(0.95, Math.round(rawPrice - 0.95) + 0.95);
  }
  if (rounding === "whole") {
    return Math.max(1, Math.round(rawPrice));
  }
  return rawPrice;
}

export interface ComputedPricing {
  price: number | null;
  compareAtPrice: number | null;
  isMsrpUsed: boolean;
  isCustomOverride: boolean;
}

/**
 * Computes both retail Price and optional Compare-at price according to merchandising settings.
 */
export function computeVariantPricing(
  variant: Pick<
    EditableVariantData,
    "msrpPrice" | "wholesalePrice" | "customRetailPrice"
  >,
  options: {
    markupMultiplier: number;
    priceRounding?: PriceRoundingMode;
    compareAtMode?: CompareAtMode;
    currency?: string;
  }
): ComputedPricing {
  const {
    markupMultiplier,
    priceRounding = "none",
    compareAtMode = "none",
    currency = "USD",
  } = options;

  const hasMsrp =
    typeof variant.msrpPrice === "number" &&
    Number.isFinite(variant.msrpPrice) &&
    variant.msrpPrice > 0;
  const hasWholesale =
    typeof variant.wholesalePrice === "number" &&
    Number.isFinite(variant.wholesalePrice) &&
    variant.wholesalePrice > 0;
  const hasCustom =
    typeof variant.customRetailPrice === "number" &&
    Number.isFinite(variant.customRetailPrice) &&
    variant.customRetailPrice >= 0;

  if (hasCustom) {
    const custom = variant.customRetailPrice as number;
    const compareAt =
      compareAtMode === "msrp_compare" &&
      hasMsrp &&
      (variant.msrpPrice as number) > custom
        ? (variant.msrpPrice as number)
        : null;
    return {
      price: custom,
      compareAtPrice: compareAt,
      isMsrpUsed: false,
      isCustomOverride: true,
    };
  }

  if (compareAtMode === "msrp_compare") {
    if (hasWholesale) {
      const markedUp = applyPriceRounding(
        (variant.wholesalePrice as number) * markupMultiplier,
        priceRounding,
        currency
      );
      const compareAt =
        hasMsrp && (variant.msrpPrice as number) > markedUp
          ? (variant.msrpPrice as number)
          : null;
      return {
        price: markedUp,
        compareAtPrice: compareAt,
        isMsrpUsed: false,
        isCustomOverride: false,
      };
    }
    if (hasMsrp) {
      return {
        price: applyPriceRounding(
          variant.msrpPrice as number,
          priceRounding,
          currency
        ),
        compareAtPrice: null,
        isMsrpUsed: true,
        isCustomOverride: false,
      };
    }
    return {
      price: null,
      compareAtPrice: null,
      isMsrpUsed: false,
      isCustomOverride: false,
    };
  }

  // Default mode ("none"): prefer explicit MSRP if present, otherwise wholesale * markup
  if (hasMsrp) {
    return {
      price: applyPriceRounding(
        variant.msrpPrice as number,
        priceRounding,
        currency
      ),
      compareAtPrice: null,
      isMsrpUsed: true,
      isCustomOverride: false,
    };
  }

  if (hasWholesale) {
    return {
      price: applyPriceRounding(
        (variant.wholesalePrice as number) * markupMultiplier,
        priceRounding,
        currency
      ),
      compareAtPrice: null,
      isMsrpUsed: false,
      isCustomOverride: false,
    };
  }

  return {
    price: null,
    compareAtPrice: null,
    isMsrpUsed: false,
    isCustomOverride: false,
  };
}

/**
 * Backwards-compatible string helper for Shopify retail Price.
 */
export function computeRetailPrice(
  variant: Pick<
    EditableVariantData,
    "msrpPrice" | "wholesalePrice" | "customRetailPrice"
  >,
  markupMultiplier: number,
  options?: Omit<ShopifyCsvOptions, "markupMultiplier">
): string {
  const result = computeVariantPricing(variant, {
    markupMultiplier,
    priceRounding: options?.priceRounding,
    compareAtMode: options?.compareAtMode,
    currency: options?.currency,
  });
  return result.price !== null ? result.price.toFixed(2) : "";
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

function mergeTags(productTags: string[] | undefined, extraTags?: string): string {
  const seen = new Set<string>();
  const merged: string[] = [];

  const pushTag = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(clean);
    }
  };

  (productTags ?? []).forEach(pushTag);
  if (extraTags) {
    extraTags.split(",").forEach(pushTag);
  }

  return merged.join(", ");
}

/** Serializes rows as CSV with a UTF-8 BOM (\uFEFF) for Excel & Shopify import compatibility. */
function rowsToCsv(rows: string[][]): string {
  const csvBody = rows
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
    .join("\r\n");

  return `\uFEFF${csvBody}`;
}

/**
 * Converts structured CatalogExtraction JSON into a Shopify-compliant CSV string
 * with UTF-8 BOM (\uFEFF) for Excel & Shopify import compatibility.
 */
export function convertToShopifyCsv(
  catalog: EditableCatalogExtraction,
  options: ShopifyCsvOptions = {}
): string {
  return rowsToCsv(buildShopifyCsvRows(catalog, options));
}

/** The Shopify product CSV as rows of cells, header row first. */
export function buildShopifyCsvRows(
  catalog: EditableCatalogExtraction,
  options: ShopifyCsvOptions = {}
): string[][] {
  const markupMultiplier =
    typeof options.markupMultiplier === "number" &&
    Number.isFinite(options.markupMultiplier) &&
    options.markupMultiplier > 0
      ? options.markupMultiplier
      : 2.0;

  const status = options.status ?? "draft";
  const currency = options.currency || catalog.currency || "USD";
  const vendorOverride = normalizeString(options.vendorOverride);

  const rows: string[][] = [[...SHOPIFY_CSV_HEADERS]];
  const usedHandles = new Set<string>();

  catalog.products.forEach((product: EditableProductData, productIndex: number) => {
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

    const variants: EditableVariantData[] =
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

    const formattedTags = mergeTags(product.tags, options.extraTags);
    const resolvedVendor = vendorOverride || normalizeString(product.vendor);

    variants.forEach((variant, variantIndex) => {
      const isFirstRow = variantIndex === 0;

      let option1Name = "";
      let option1Value = "";
      let option2Name = "";
      let option2Value = "";

      if (!hasExplicitOptions && variants.length === 1) {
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

      const pricing = computeVariantPricing(variant, {
        markupMultiplier,
        priceRounding: options.priceRounding,
        compareAtMode: options.compareAtMode,
        currency,
      });

      const row = [
        isFirstRow ? normalizeString(product.title) : "",
        uniqueHandle,
        isFirstRow ? normalizeString(product.descriptionHtml) : "",
        isFirstRow ? resolvedVendor : "",
        isFirstRow ? normalizeString(product.productType) : "",
        isFirstRow ? formattedTags : "",
        isFirstRow ? status : "",
        option1Name,
        option1Value,
        option2Name,
        option2Value,
        normalizeString(variant.sku),
        formatOptionalDecimal(pricing.price),
        formatOptionalDecimal(pricing.compareAtPrice),
        formatOptionalDecimal(variant.wholesalePrice),
        normalizeString(variant.barcode),
        formatOptionalWeight(variant.weightGrams),
      ];

      rows.push(row);
    });
  });

  return rows;
}

/**
 * Converts structured CatalogExtraction JSON into WooCommerce's official
 * built-in Product CSV Importer format (`simple`, `variable`, and `variation` rows).
 */
export function convertToWooCommerceCsv(
  catalog: EditableCatalogExtraction,
  options: ShopifyCsvOptions = {}
): string {
  return rowsToCsv(buildWooCommerceCsvRows(catalog, options));
}

/** The WooCommerce product CSV as rows of cells, header row first. */
export function buildWooCommerceCsvRows(
  catalog: EditableCatalogExtraction,
  options: ShopifyCsvOptions = {}
): string[][] {
  const markupMultiplier =
    typeof options.markupMultiplier === "number" &&
    Number.isFinite(options.markupMultiplier) &&
    options.markupMultiplier > 0
      ? options.markupMultiplier
      : 2.0;

  const publishedFlag = options.status === "active" ? "1" : "-1"; // -1 = Draft in WooCommerce
  const currency = options.currency || catalog.currency || "USD";
  const vendorOverride = normalizeString(options.vendorOverride);

  const rows: string[][] = [[...WOOCOMMERCE_CSV_HEADERS]];
  const usedParentSkus = new Set<string>();

  catalog.products.forEach((product: EditableProductData, productIndex: number) => {
    const variants: EditableVariantData[] =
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

    const resolvedVendor = vendorOverride || normalizeString(product.vendor);
    const extraWithVendor = [options.extraTags, resolvedVendor]
      .filter(Boolean)
      .join(", ");
    const formattedTags = mergeTags(product.tags, extraWithVendor);
    const category = normalizeString(product.productType);

    if (!hasExplicitOptions && variants.length === 1) {
      const single = variants[0];
      const pricing = computeVariantPricing(single, {
        markupMultiplier,
        priceRounding: options.priceRounding,
        compareAtMode: options.compareAtMode,
        currency,
      });

      const hasSale =
        pricing.compareAtPrice !== null &&
        pricing.price !== null &&
        pricing.compareAtPrice > pricing.price;

      rows.push([
        "simple",
        normalizeString(single.sku),
        normalizeString(single.barcode),
        normalizeString(product.title),
        publishedFlag,
        normalizeString(product.descriptionHtml),
        formatOptionalDecimal(hasSale ? pricing.compareAtPrice : pricing.price),
        hasSale ? formatOptionalDecimal(pricing.price) : "",
        category,
        formattedTags,
        formatOptionalWeight(single.weightGrams),
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
      ]);
      return;
    }

    // Variable parent product + child variations
    const baseHandle = sanitizeHandle(
      product.handle || product.title,
      productIndex
    );
    let parentSku = `PARENT-${baseHandle.toUpperCase()}`;
    let suffix = 2;
    while (usedParentSkus.has(parentSku)) {
      parentSku = `PARENT-${baseHandle.toUpperCase()}-${suffix}`;
      suffix += 1;
    }
    usedParentSkus.add(parentSku);

    const opt1Name =
      variants.map((v) => normalizeString(v.option1Name)).find(Boolean) ||
      "Option";
    const opt2Name =
      variants.map((v) => normalizeString(v.option2Name)).find(Boolean) || "";

    const allOpt1Values = Array.from(
      new Set(
        variants
          .map((v, i) => normalizeString(v.option1Value) || `Variant ${i + 1}`)
          .filter(Boolean)
      )
    ).join(", ");

    const allOpt2Values = opt2Name
      ? Array.from(
          new Set(
            variants.map((v) => normalizeString(v.option2Value)).filter(Boolean)
          )
        ).join(", ")
      : "";

    // Parent variable row
    rows.push([
      "variable",
      parentSku,
      "",
      normalizeString(product.title),
      publishedFlag,
      normalizeString(product.descriptionHtml),
      "",
      "",
      category,
      formattedTags,
      "",
      "",
      opt1Name,
      allOpt1Values,
      "1",
      "1",
      opt2Name,
      allOpt2Values,
      opt2Name ? "1" : "",
      opt2Name ? "1" : "",
    ]);

    // Child variation rows
    variants.forEach((variant, variantIndex) => {
      const pricing = computeVariantPricing(variant, {
        markupMultiplier,
        priceRounding: options.priceRounding,
        compareAtMode: options.compareAtMode,
        currency,
      });

      const hasSale =
        pricing.compareAtPrice !== null &&
        pricing.price !== null &&
        pricing.compareAtPrice > pricing.price;

      const opt1Val =
        normalizeString(variant.option1Value) || `Variant ${variantIndex + 1}`;
      const opt2Val = normalizeString(variant.option2Value);

      rows.push([
        "variation",
        normalizeString(variant.sku),
        normalizeString(variant.barcode),
        `${normalizeString(product.title)} - ${[opt1Val, opt2Val]
          .filter(Boolean)
          .join(", ")}`,
        publishedFlag,
        "",
        formatOptionalDecimal(hasSale ? pricing.compareAtPrice : pricing.price),
        hasSale ? formatOptionalDecimal(pricing.price) : "",
        "",
        "",
        formatOptionalWeight(variant.weightGrams),
        parentSku,
        opt1Name,
        opt1Val,
        "",
        "1",
        opt2Val ? opt2Name : "",
        opt2Val,
        "",
        opt2Val ? "1" : "",
      ]);
    });
  });

  return rows;
}
