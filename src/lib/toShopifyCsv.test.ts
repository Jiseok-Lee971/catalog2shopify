import assert from "node:assert/strict";
import {
  SHOPIFY_CSV_HEADERS,
  convertToShopifyCsv,
  escapeCsvCell,
} from "./toShopifyCsv.ts";
import type { CatalogExtraction } from "./schema.ts";

// 1. Test CSV escaping (commas, quotes, newlines)
assert.equal(escapeCsvCell("Simple"), "Simple");
assert.equal(escapeCsvCell("Hello, World"), '"Hello, World"');
assert.equal(escapeCsvCell('12" Ceramic Bowl'), '"12"" Ceramic Bowl"');
assert.equal(escapeCsvCell("Line 1\nLine 2"), '"Line 1\nLine 2"');
assert.equal(escapeCsvCell(null), "");

// 2. Test full Shopify CSV conversion rules
const sampleCatalog: CatalogExtraction = {
  currency: "USD",
  products: [
    {
      title: "Organic Cotton Tote Bag",
      handle: "organic-cotton-tote-bag",
      descriptionHtml: "<p>Heavyweight 12oz canvas.</p><ul><li>100% cotton</li></ul>",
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

// Must start with UTF-8 BOM
assert.ok(csv.startsWith("\uFEFF"), "CSV must start with UTF-8 BOM");

const lines = csv.slice(1).split("\r\n");
assert.equal(lines.length, 4, "Header + 2 variants + 1 single product = 4 rows");

// Verify header row matches exact Shopify specification
assert.equal(lines[0], SHOPIFY_CSV_HEADERS.join(","));

// Verify first variant row of product 1
assert.ok(lines[1].startsWith("Organic Cotton Tote Bag,organic-cotton-tote-bag,"));
assert.ok(lines[1].includes(",draft,Color,Black,Size,Small,00123-BLK-S,17.00,,8.50,0012345678905,250"));

// Verify second variant row of product 1 (shared columns blank, handle kept, MSRP used over markup)
assert.equal(
  lines[2],
  ",organic-cotton-tote-bag,,,,,,," +
    "Natural,,Large,00123-NAT-L,24.99,,10.00,0012345678912,310"
);

// Verify single product without options uses Title / Default Title & escaped title & sanitized handle
assert.ok(lines[3].startsWith('"Artisan 12"" Ceramic Vase, Matte",artisan-ceramic-vase,'));
assert.ok(lines[3].includes(",draft,Title,Default Title,,,00999,30.00,,15.00,,"));

console.log("All Shopify CSV conversion tests passed!");
