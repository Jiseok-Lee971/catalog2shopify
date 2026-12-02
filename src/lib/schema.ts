import { z } from "zod";

export const VariantSchema = z.object({
  sku: z
    .string()
    .nullable()
    .describe(
      "Product SKU or item code exactly as shown in the document. Preserve leading zeros. Return null if not present."
    ),
  option1Name: z
    .string()
    .nullable()
    .describe(
      "First option dimension name (e.g. 'Color', 'Size', 'Material'). Return null if the product has no options."
    ),
  option1Value: z
    .string()
    .nullable()
    .describe(
      "First option value (e.g. 'Black', 'Medium', '500ml'). Return null if the product has no options."
    ),
  option2Name: z
    .string()
    .nullable()
    .describe(
      "Second option dimension name (e.g. 'Size', 'Pack'). Return null if there is no second option."
    ),
  option2Value: z
    .string()
    .nullable()
    .describe(
      "Second option value (e.g. 'Large', '12-Pack'). Return null if there is no second option."
    ),
  wholesalePrice: z
    .number()
    .nullable()
    .describe(
      "Wholesale unit price as a pure float with currency symbols and commas removed (e.g. 12.5). For tiered/volume pricing, ALWAYS use the smallest order quantity tier (the highest unit price, NOT the bulk discount price). Return null if absent."
    ),
  msrpPrice: z
    .number()
    .nullable()
    .describe(
      "Manufacturer Suggested Retail Price (MSRP / RRP / Retail Price) as a pure float, if explicitly listed. Return null if not listed."
    ),
  barcode: z
    .string()
    .nullable()
    .describe(
      "UPC, EAN, ISBN, or GTIN barcode string exactly as shown, preserving all leading zeros. Return null if not present."
    ),
  weightGrams: z
    .number()
    .nullable()
    .describe(
      "Product weight converted to grams as a number (e.g. 1 kg -> 1000, 1 lb -> 453.59, 1 oz -> 28.35). Return null if weight is not specified."
    ),
});

export const ProductSchema = z.object({
  title: z
    .string()
    .min(1)
    .describe(
      "Clean parent product title with variant-specific attributes (color, size, flavor) removed when variants are grouped."
    ),
  handle: z
    .string()
    .min(1)
    .describe(
      "Shopify URL handle slug using only lowercase ASCII letters, digits, and hyphens (e.g. 'organic-cotton-tote-bag')."
    ),
  descriptionHtml: z
    .string()
    .describe(
      "Concise, clean HTML product description using ONLY <p>, <ul>, and <li> tags based strictly on facts in the document."
    ),
  vendor: z
    .string()
    .nullable()
    .describe(
      "Brand, manufacturer, or wholesale supplier name if stated in the document. Return null if not present."
    ),
  productType: z
    .string()
    .nullable()
    .describe(
      "Product category or type (e.g. 'Tote Bags', 'Skincare', 'Ceramic Mug'). Return null if unclear."
    ),
  tags: z
    .array(z.string())
    .describe(
      "3 to 5 concise, relevant Shopify tags derived strictly from the catalog content."
    ),
  variants: z
    .array(VariantSchema)
    .min(1)
    .describe(
      "List of at least 1 variant for this product. Group rows that differ only by options (color, size, etc.) under one parent product."
    ),
});

export const CatalogExtractionSchema = z.object({
  currency: z
    .string()
    .describe(
      "3-letter ISO 4217 currency code detected from the document (e.g. 'USD', 'EUR', 'GBP', 'KRW'). Default to 'USD' if unspecified."
    ),
  products: z
    .array(ProductSchema)
    .describe("Extracted list of parent products and their variants."),
});

export type VariantData = z.infer<typeof VariantSchema>;
export type ProductData = z.infer<typeof ProductSchema>;
export type CatalogExtraction = z.infer<typeof CatalogExtractionSchema>;
