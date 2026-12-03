import type { CatalogExtraction, ProductData } from "./schema";

/**
 * Merges ordered chunk extractions into a single CatalogExtraction.
 * If the same product handle spans across a chunk boundary, its variants
 * are merged onto the existing parent product.
 */
export function mergeCatalogExtractions(
  extractions: CatalogExtraction[]
): CatalogExtraction {
  const currency =
    extractions.find((e) => e.currency && e.currency.trim().length > 0)
      ?.currency || "USD";

  const mergedProducts: ProductData[] = [];
  const productByHandle = new Map<string, ProductData>();

  for (const extraction of extractions) {
    for (const product of extraction.products) {
      const normalizedHandle = product.handle.trim().toLowerCase();
      const existing = productByHandle.get(normalizedHandle);

      if (existing) {
        // Avoid duplicating identical SKUs if overlap occurs
        const existingSkus = new Set(
          existing.variants
            .map((v) => (v.sku ? v.sku.trim().toLowerCase() : ""))
            .filter(Boolean)
        );
        for (const variant of product.variants) {
          const skuKey = variant.sku ? variant.sku.trim().toLowerCase() : "";
          if (!skuKey || !existingSkus.has(skuKey)) {
            existing.variants.push(variant);
            if (skuKey) existingSkus.add(skuKey);
          }
        }
      } else {
        const cloned: ProductData = {
          ...product,
          variants: [...product.variants],
        };
        productByHandle.set(normalizedHandle, cloned);
        mergedProducts.push(cloned);
      }
    }
  }

  return {
    currency,
    products: mergedProducts,
  };
}
