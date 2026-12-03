import assert from "node:assert/strict";
import {
  SHOPIFY_CSV_HEADERS,
  WOOCOMMERCE_CSV_HEADERS,
  applyPriceRounding,
  convertToShopifyCsv,
  convertToWooCommerceCsv,
  escapeCsvCell,
} from "./toShopifyCsv.ts";
import type { EditableCatalogExtraction } from "./toShopifyCsv.ts";

// 1. Test CSV escaping (commas, quotes, newlines)
assert.equal(escapeCsvCell("Simple"), "Simple");
assert.equal(escapeCsvCell("Hello, World"), '"Hello, World"');
assert.equal(escapeCsvCell('12" Ceramic Bowl'), '"12"" Ceramic Bowl"');
assert.equal(escapeCsvCell("Line 1\nLine 2"), '"Line 1\nLine 2"');
assert.equal(escapeCsvCell(null), "");

// 2. Test psychological price rounding
assert.equal(applyPriceRounding(17.0, "99", "USD"), 16.99);
assert.equal(applyPriceRounding(17.6, "99", "USD"), 17.99);
assert.equal(applyPriceRounding(17.0, "95", "USD"), 16.95);
assert.equal(applyPriceRounding(17.4, "whole", "USD"), 17);
assert.equal(applyPriceRounding(21000, "99", "KRW"), 20900);

// 3. Test full Shopify CSV conversion rules (default)
const sampleCatalog: EditableCatalogExtraction = {
  currency: "USD",
  products: [
    {
      title: "Organic Cotton Tote Bag",
      handle: "organic-cotton-tote-bag",
      descriptionHtml:
        "<p>Heavyweight 12oz canvas.</p><ul><li>100% cotton</li></ul>",
      vendor: "EcoSupply Co.",
      productType: "Tote Bags",
      tags: ["cotton", "tote", "eco-friendly"],
      variants: [
        {
          sku: "00123-BLK-S",
          option1Name: "Color",
          option1Value: "Black",
          option2Name: "Size",
          option2Value: "Small",
          wholesalePrice: 8.5,
          msrpPrice: null,
          barcode: "0012345678905",
          weightGrams: 250,
        },
        {
          sku: "00123-NAT-L",
          option1Name: "Color",
          option1Value: "Natural",
          option2Name: "Size",
          option2Value: "Large",
          wholesalePrice: 10.0,
          msrpPrice: 24.99,
          barcode: "0012345678912",
          weightGrams: 310,
        },
      ],
    },
    {
      title: 'Artisan 12" Ceramic Vase, Matte',
      handle: "Artisan Ceramic Vase!!",
      descriptionHtml: "<p>Handcrafted ceramic vase.</p>",
      vendor: null,
      productType: "Home Decor",
      tags: ["ceramic", "vase", "decor"],
      variants: [
        {
          sku: "00999",
          option1Name: null,
          option1Value: null,
          option2Name: null,
          option2Value: null,
          wholesalePrice: 15.0,
          msrpPrice: null,
          barcode: null,
          weightGrams: null,
        },
      ],
    },
  ],
};

const csv = convertToShopifyCsv(sampleCatalog, { markupMultiplier: 2.0 });
assert.ok(csv.startsWith("\uFEFF"), "CSV must start with UTF-8 BOM");
const lines = csv.slice(1).split("\r\n");
assert.equal(lines.length, 4);
assert.equal(lines[0], SHOPIFY_CSV_HEADERS.join(","));
assert.ok(
  lines[1].includes(
    ",draft,Color,Black,Size,Small,00123-BLK-S,17.00,,8.50,0012345678905,250"
  )
);
assert.equal(
  lines[2],
  ",organic-cotton-tote-bag,,,,,,,Natural,,Large,00123-NAT-L,24.99,,10.00,0012345678912,310"
);
assert.ok(
  lines[3].includes(",draft,Title,Default Title,,,00999,30.00,,15.00,,")
);

// 4. Test merchandising rules (.99 rounding + MSRP as Compare-at + Vendor override + Extra tags)
const merchCsv = convertToShopifyCsv(sampleCatalog, {
  markupMultiplier: 2.0,
  priceRounding: "99",
  compareAtMode: "msrp_compare",
  vendorOverride: "My Boutique",
  extraTags: "FW26, Wholesale",
});
const merchLines = merchCsv.slice(1).split("\r\n");
// Variant 1: 8.5 * 2 = 17.00 -> rounded .99 -> 16.99, no MSRP
assert.ok(merchLines[1].includes(",My Boutique,Tote Bags,"));
assert.ok(merchLines[1].includes("FW26, Wholesale"));
assert.ok(merchLines[1].includes(",00123-BLK-S,16.99,,8.50,"));
// Variant 2: 10.0 * 2 = 20.00 -> rounded .99 -> 19.99, Compare-at = 24.99
assert.ok(merchLines[2].includes(",00123-NAT-L,19.99,24.99,10.00,"));

// 5. Test WooCommerce CSV conversion
const wooCsv = convertToWooCommerceCsv(sampleCatalog, {
  markupMultiplier: 2.0,
  compareAtMode: "msrp_compare",
});
assert.ok(wooCsv.startsWith("\uFEFF"));
const wooLines = wooCsv.slice(1).split("\r\n");
assert.equal(wooLines[0], WOOCOMMERCE_CSV_HEADERS.map(escapeCsvCell).join(","));
// 1 variable parent + 2 variations + 1 simple = 4 product rows + 1 header = 5 lines
assert.equal(wooLines.length, 5);
assert.ok(wooLines[1].startsWith("variable,PARENT-ORGANIC-COTTON-TOTE-BAG,"));
assert.ok(wooLines[2].startsWith("variation,00123-BLK-S,0012345678905,"));
assert.ok(wooLines[4].startsWith("simple,00999,,"));

console.log("All Shopify & WooCommerce CSV conversion tests passed!");
