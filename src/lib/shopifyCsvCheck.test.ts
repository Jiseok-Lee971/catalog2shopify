import assert from "node:assert/strict";
import { parseCsv } from "./csvParse.ts";
import {
  checkShopifyCsv,
  decodeCsvBytes,
  isValidGtin,
} from "./shopifyCsvCheck.ts";
import { convertToShopifyCsv } from "./toShopifyCsv.ts";

const rules = (r: ReturnType<typeof checkShopifyCsv>) =>
  r.issues.map((i) => i.rule).sort();

// 1. Parser: quotes, escaped quotes, line breaks inside quotes, CRLF
{
  const p = parseCsv('a,b\r\n"x, y","say ""hi"""\n"line1\nline2",z');
  assert.deepEqual(p.rows, [
    ["a", "b"],
    ["x, y", 'say "hi"'],
    ["line1\nline2", "z"],
  ]);
  assert.deepEqual(p.rowLines, [1, 2, 3]);
  assert.equal(p.delimiter, ",");
  assert.equal(p.unclosedQuoteLine, null);

  const semi = parseCsv("Title;Price\nMug;12,50");
  assert.equal(semi.delimiter, ";");
  assert.deepEqual(semi.rows[1], ["Mug", "12,50"]);

  const broken = parseCsv('Title,Description\nMug,"Big 12" mug\n');
  assert.ok(broken.strayQuoteLines.length > 0 || broken.unclosedQuoteLine !== null);
}

// 2. GTIN check digits
assert.equal(isValidGtin("036000291452"), true);
assert.equal(isValidGtin("036000291453"), false);
assert.equal(isValidGtin("4006381333931"), true);
assert.equal(isValidGtin("12345"), false);

// 3. A file written by our own converter passes with no errors
{
  const csv = convertToShopifyCsv({
    currency: "USD",
    products: [
      {
        title: "Kyoto Ceramic Dripper",
        handle: "kyoto-ceramic-dripper",
        descriptionHtml: "<p>Hand glazed.</p>",
        vendor: "Kyoto Ware",
        productType: "Coffee",
        tags: ["coffee"],
        variants: [
          {
            sku: "00340-WHT-S",
            option1Name: "Finish",
            option1Value: "Matte White",
            option2Name: "Size",
            option2Value: "1-2 Cup",
            wholesalePrice: 16.5,
            msrpPrice: 33,
            barcode: "036000291452",
            weightGrams: 400,
          },
          {
            sku: "00340-WHT-L",
            option1Name: "Finish",
            option1Value: "Matte White",
            option2Name: "Size",
            option2Value: "3-4 Cup",
            wholesalePrice: 19.5,
            msrpPrice: 39,
            barcode: "4006381333931",
            weightGrams: 520,
          },
        ],
      },
      {
        title: "Linen Tea Towel",
        handle: "linen-tea-towel",
        descriptionHtml: "",
        vendor: "",
        productType: "",
        tags: [],
        variants: [
          {
            sku: "TT-01",
            option1Name: null,
            option1Value: null,
            option2Name: null,
            option2Value: null,
            wholesalePrice: 6,
            msrpPrice: null,
            barcode: null,
            weightGrams: null,
          },
        ],
      },
    ],
  });
  const r = checkShopifyCsv(csv, { byteLength: csv.length, wasUtf8: true });
  assert.equal(r.errorCount, 0, JSON.stringify(r.issues, null, 2));
  assert.equal(r.warningCount, 0, JSON.stringify(r.issues, null, 2));
  assert.equal(r.products, 2);
  assert.equal(r.variants, 3);
  assert.equal(r.format, "current");
  assert.equal(r.fixedCsv, null);
}

// 4. A clean legacy export, including image-only rows, passes
{
  const legacy = [
    "Handle,Title,Body (HTML),Vendor,Type,Tags,Published,Option1 Name,Option1 Value,Variant SKU,Variant Grams,Variant Inventory Tracker,Variant Inventory Qty,Variant Inventory Policy,Variant Fulfillment Service,Variant Price,Variant Compare At Price,Variant Requires Shipping,Variant Taxable,Variant Barcode,Image Src,Image Position,Gift Card,Variant Weight Unit,Status",
    "beanie,Wool Beanie,<p>Warm</p>,Knitco,Hats,winter,TRUE,Color,Grey,BN-GRY,120,shopify,10,deny,manual,28.00,,TRUE,TRUE,036000291452,https://cdn.example.com/beanie.jpg,1,FALSE,g,active",
    "beanie,,,,,,,,Navy,BN-NVY,120,shopify,4,deny,manual,28.00,,TRUE,TRUE,,https://cdn.example.com/beanie-navy.jpg,2,,g,",
    "beanie,,,,,,,,,,,,,,,,,,,,https://cdn.example.com/beanie-back.jpg,3,,,",
  ].join("\n");
  const r = checkShopifyCsv(legacy, { wasUtf8: true });
  assert.equal(r.format, "legacy");
  assert.equal(r.errorCount, 0, JSON.stringify(r.issues, null, 2));
  assert.equal(r.warningCount, 0, JSON.stringify(r.issues, null, 2));
  assert.equal(r.products, 1);
  assert.equal(r.variants, 2);
}

// 5. A messy file: every fixable problem is fixed, the rest are reported
{
  const messy = [
    "Title,handle,Option1 name,Option1 value,SKU,Price,Compare-at price,Barcodes,Status,Published on online store,Weight value (grams),Weight unit for display,Product image URL",
    "Tote Bag,Tote Bag,Color,Black,TB-1,$24.99,19.99,36000291452,Active,yes,250g,lbs,https://cdn.example.com/tote black.jpg",
    ",Tote Bag,Colour,black ,TB-2,\"1,299.00\",,3.6E+11,,,250,,C:\\Users\\me\\tote.jpg",
    ",Tote Bag,,Navy,TB-3,24.99,,,,,,,",
    ",Tote Bag,,Navy,TB-3,24.99,,,,,,,",
    "",
    "Size Tee,size-tee,Size,2-Jan,ST-1,,,,draft,false,,,",
  ].join("\n");
  const r = checkShopifyCsv(messy, { wasUtf8: true });
  const found = rules(r);
  for (const rule of [
    "header-spelling",
    "bad-handle",
    "option-name-mismatch",
    "option-value-case",
    "price-format",
    "barcode-leading-zero",
    "barcode-scientific",
    "status-case",
    "boolean-synonym",
    "weight-format",
    "weight-unit-format",
    "image-space",
    "image-local",
    "duplicate-variant",
    "duplicate-sku",
    "blank-row",
    "date-option",
    "price-missing",
    "compare-at-low",
  ]) {
    assert.ok(found.includes(rule), `expected ${rule} in ${found.join(", ")}`);
  }
  assert.ok(r.fixedCsv, "a fixed CSV is produced");

  const fixed = parseCsv(r.fixedCsv as string).rows;
  assert.equal(fixed[0][1], "URL handle");
  assert.equal(fixed[1][1], "tote-bag");
  assert.equal(fixed[2][1], "tote-bag");
  assert.equal(fixed[1][5], "24.99");
  assert.equal(fixed[2][5], "1299.00");
  assert.equal(fixed[1][7], "036000291452");
  assert.equal(fixed[2][7], "3.6E+11", "lost digits are left for the merchant");
  assert.equal(fixed[1][8], "active");
  assert.equal(fixed[1][9], "true");
  assert.equal(fixed[1][10], "250");
  assert.equal(fixed[1][11], "lb");
  assert.equal(fixed[2][2], "Color");
  assert.equal(fixed[2][3], "Black");
  assert.equal(fixed[1][12], "https://cdn.example.com/tote%20black.jpg");
  assert.equal(fixed.length, 6, "blank row removed");

  // Re-checking the fixed file leaves only problems a person has to solve
  const again = checkShopifyCsv(r.fixedCsv as string, { wasUtf8: true });
  assert.ok(again.issues.every((i) => !i.fixable), JSON.stringify(again.issues.filter((i) => i.fixable), null, 2));
  assert.equal(again.fixedCsv, null);
}

// 6. Semicolons and decimal commas from European Excel
{
  const euro = "Title;URL handle;Option1 name;Option1 value;Price\nMug;mug;Title;Default Title;12,50";
  const r = checkShopifyCsv(euro, { wasUtf8: true });
  assert.ok(rules(r).includes("delimiter"));
  assert.ok(rules(r).includes("price-format"));
  const fixed = parseCsv(r.fixedCsv as string);
  assert.equal(fixed.delimiter, ",");
  assert.equal(fixed.rows[1][4], "12.50");
}

// 7. Structural errors
{
  const noOptions = "Title,URL handle,SKU,Price\nMug,mug,M-1,10.00";
  assert.ok(rules(checkShopifyCsv(noOptions)).includes("sku-without-options"));

  const both = "Title,URL handle,Barcode,Barcodes\nMug,mug,1,2";
  assert.ok(rules(checkShopifyCsv(both)).includes("same-field-twice"));

  const noTitle = "URL handle,Price\nmug,10";
  assert.ok(rules(checkShopifyCsv(noTitle)).includes("missing-title"));

  const fourOptions = "Title,URL handle,Option4 name\nMug,mug,x";
  assert.ok(rules(checkShopifyCsv(fourOptions)).includes("too-many-options"));

  const orphan =
    "Title,URL handle,Option1 name,Option1 value,Price\nMug,mug,Size,S,10\n,,,M,10";
  assert.ok(rules(checkShopifyCsv(orphan)).includes("empty-handle"));

  const missingValue =
    "Title,URL handle,Option1 name,Option1 value,SKU\nMug,mug,Size,S,A\n,mug,,,B";
  assert.ok(rules(checkShopifyCsv(missingValue)).includes("option-value-missing"));

  const tooLarge = checkShopifyCsv("Title\nMug", { byteLength: 16 * 1024 * 1024 });
  assert.ok(rules(tooLarge).includes("file-too-large"));

  assert.ok(rules(checkShopifyCsv("")).includes("empty"));
}

// 8. Windows-1252 files are detected and re-read
{
  const bytes = new Uint8Array([0x54, 0x69, 0x74, 0x6c, 0x65, 0x0a, 0x43, 0x61, 0x66, 0xe9]); // "Title\nCafé"
  const decoded = decodeCsvBytes(bytes);
  assert.equal(decoded.wasUtf8, false);
  assert.equal(decoded.text, "Title\nCafé");
  const r = checkShopifyCsv(decoded.text, { wasUtf8: decoded.wasUtf8 });
  assert.ok(rules(r).includes("not-utf8"));
  assert.ok(r.fixedCsv?.includes("Café"));

  const utf8 = decodeCsvBytes(new TextEncoder().encode("Title\nCafé"));
  assert.equal(utf8.wasUtf8, true);
}

console.log("shopifyCsvCheck tests passed");
