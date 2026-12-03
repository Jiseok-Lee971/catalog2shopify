// Generates public/sample-wholesale-line-sheet.pdf: a fictional 3-page supplier
// line sheet used by the "Try a sample" button. Mixes prose, tables, tiered
// pricing, promo noise, leading-zero barcodes, and product photos on purpose.
// The photos (src/assets/sample-products) are AI-generated fictional products;
// the home page shows the same files, so keep the two in sync.
// Run: node scripts/generate-sample-pdf.mjs
import { readFile, writeFile } from "node:fs/promises";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const doc = await PDFDocument.create({ updateMetadata: false });
const regular = await doc.embedFont(StandardFonts.Helvetica);
const bold = await doc.embedFont(StandardFonts.HelveticaBold);
const serif = await doc.embedFont(StandardFonts.TimesRomanItalic);

async function photo(name) {
  const bytes = await readFile(
    new URL(`../src/assets/sample-products/${name}.jpg`, import.meta.url)
  );
  return doc.embedJpg(bytes);
}

const photos = {
  dripperWide: await photo("dripper-wide"),
  beanie: await photo("beanie"),
  towels: await photo("towels"),
  mugs: await photo("mugs"),
  tote: await photo("tote"),
  candles: await photo("candles"),
};

/** Draws an image whose top edge sits level with the text line at `y`; returns its bottom. */
function drawPhoto(page, image, x, y, width, height) {
  const top = y + 9;
  page.drawImage(image, { x, y: top - height, width, height });
  return top - height;
}

const INK = rgb(0.1, 0.1, 0.09);
const MUTED = rgb(0.45, 0.43, 0.4);
const ACCENT = rgb(0.49, 0.17, 0.15);
const W = 612;
const H = 792;
const M = 54;

function header(page, n) {
  page.drawText("ALDER & PINE SUPPLY CO.", { x: M, y: H - 60, size: 18, font: bold, color: INK });
  page.drawText("Spring 2027 Wholesale Line Sheet  |  Fictional sample for CatalogToCSV", {
    x: M, y: H - 78, size: 9, font: regular, color: MUTED,
  });
  page.drawText(`Page ${n} of 3`, { x: W - M - 50, y: H - 60, size: 9, font: regular, color: MUTED });
  page.drawLine({ start: { x: M, y: H - 88 }, end: { x: W - M, y: H - 88 }, thickness: 0.8, color: MUTED });
}

function paragraph(page, text, y, { font = regular, size = 10.5, color = INK, width = W - 2 * M } = {}) {
  const words = text.split(" ");
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width) {
      page.drawText(line, { x: M, y, size, font, color });
      y -= size * 1.45;
      line = word;
    } else {
      line = next;
    }
  }
  if (line) {
    page.drawText(line, { x: M, y, size, font, color });
    y -= size * 1.45;
  }
  return y - 6;
}

function section(page, title, y) {
  page.drawText(title.toUpperCase(), { x: M, y, size: 10, font: bold, color: ACCENT });
  return y - 18;
}

function table(page, columns, rows, y) {
  let x = M;
  columns.forEach(([label, width]) => {
    page.drawText(label, { x, y, size: 8.5, font: bold, color: MUTED });
    x += width;
  });
  y -= 6;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: MUTED });
  y -= 14;
  for (const row of rows) {
    x = M;
    row.forEach((cell, i) => {
      page.drawText(String(cell), { x, y, size: 9.5, font: i === 0 ? bold : regular, color: INK });
      x += columns[i][1];
    });
    y -= 17;
  }
  return y - 8;
}

// Page 1: prose-heavy brochure copy
let page = doc.addPage([W, H]);
header(page, 1);
let y = H - 116;
y = paragraph(page, "Opening order minimum $300.00  |  Free freight on orders over $1,000  |  Net 30 for approved accounts  |  Visit us at Booth #412!", y, { size: 9, color: MUTED });
y -= 8;
y = section(page, "Artisan Coffee Collection", y);
y = drawPhoto(page, photos.dripperWide, M, y, 288, 162) - 18;
y = paragraph(page, "Our Kyoto Ceramic Pour-Over Dripper comes in two finishes and two sizes. In Matte White, the 1-2 Cup (code 00340-WHT-S) is $16.50, while the 3-4 Cup (00340-WHT-L) is $19.50. In Raw Terracotta, the 1-2 Cup (00340-TER-S) is $16.50 and the 3-4 Cup (00340-TER-L) is $19.50. Hand-thrown stoneware with a single drain hole for a slower, sweeter extraction.", y, { font: serif, size: 11.5 });
y -= 6;

// Photo on the right, copy wrapped beside it.
const THUMB = 92;
const besideWidth = W - 2 * M - THUMB - 20;
y = section(page, "Winter Knitwear", y);
let thumbBottom = drawPhoto(page, photos.beanie, W - M - THUMB, y, THUMB, THUMB);
y = paragraph(page, "The Alpine Merino Beanie comes in Forest Green (00912-GRN, UPC 007410091201) and Navy (00912-NVY, UPC 007410091202). $14.25 per piece for 6-23 pcs, dropping to $12.00 for 24+. MSRP $34.00. 100% extra-fine merino, rib knit. Weighs 3.5 oz.", y, { font: serif, size: 11.5, width: besideWidth });
y = Math.min(y, thumbBottom - 16) - 6;
y = section(page, "Kitchen Linens", y);
thumbBottom = drawPhoto(page, photos.towels, W - M - THUMB, y, THUMB, THUMB);
y = paragraph(page, "Our Cotton Waffle Tea Towel (20 x 28 in) is offered in Oat (TT-OAT), Clay (TT-CLY) and Slate (TT-SLT) at $5.80 each, sold in packs of 6. Suggested retail $14.00.", y, { font: serif, size: 11.5, width: besideWidth });
y = Math.min(y, thumbBottom - 16);

// Page 2: structured table
page = doc.addPage([W, H]);
header(page, 2);
y = H - 116;
y = section(page, "Home & Table  -  Price List", y);
{
  const size = 156;
  const gap = (W - 2 * M - 3 * size) / 2;
  let bottom = y;
  [photos.mugs, photos.tote, photos.candles].forEach((image, i) => {
    bottom = drawPhoto(page, image, M + i * (size + gap), y, size, size);
  });
  y = bottom - 24;
}
y = table(
  page,
  [["Item", 170], ["SKU", 100], ["Color / Size", 110], ["Wholesale", 65], ["MSRP", 60]],
  [
    ["Linen Bib Apron", "LA-NAT", "Natural", "$18.00", "$42.00"],
    ["", "LA-CHR", "Charcoal", "$18.00", "$42.00"],
    ["Stoneware Mug 12 oz", "SM-SAGE", "Sage", "$7.50", "$18.00"],
    ["", "SM-SAND", "Sand", "$7.50", "$18.00"],
    ["", "SM-INK", "Ink Blue", "$7.50", "$18.00"],
    ["Waxed Canvas Tote", "WT-OLV-S", "Olive / Small", "$24.00", "$58.00"],
    ["", "WT-OLV-L", "Olive / Large", "$29.00", "$68.00"],
    ["", "WT-BLK-S", "Black / Small", "$24.00", "$58.00"],
    ["", "WT-BLK-L", "Black / Large", "$29.00", "$68.00"],
    ["Beeswax Taper Candles (pair)", "BC-IVY", "Ivory", "$6.25", "$15.00"],
    ["", "BC-HON", "Honey", "$6.25", "$15.00"],
    ["Olive Wood Spoon Set (3 pc)", "OW-SET3", "-", "$11.40", "$28.00"],
  ],
  y
);
y = paragraph(page, "Prices are per unit in USD. Case packs of 4 unless noted. Display fixtures available on request (not for resale).", y, { size: 9, color: MUTED });

// Page 3: mixed layout with barcodes and weights
page = doc.addPage([W, H]);
header(page, 3);
y = H - 116;
y = section(page, "Bath & Body", y);
y = table(
  page,
  [["Item", 170], ["SKU", 90], ["Barcode", 110], ["Wholesale", 65], ["Weight", 60]],
  [
    ["Cedar & Sage Soap Bar", "CS-SOAP", "0081234500101", "$4.10", "4.2 oz"],
    ["Wool Dryer Balls (set of 3)", "WD-BALL3", "0081234500118", "$9.00", "6 oz"],
    ["Ceramic Incense Holder", "CI-HOLD", "0081234500125", "$5.75", "3 oz"],
  ],
  y
);
y -= 4;
y = section(page, "Bar Tools", y);
y = paragraph(page, "Solid Brass Bottle Opener, SKU BR-OPEN, $8.20 wholesale, MSRP $22.00. Hand-polished; patinas with use. Glass Oil Cruet with cork pourer in Clear (GC-CLR) or Amber (GC-AMB), 500 ml, $10.50 each or $9.25 each for 12+.", y, { font: serif, size: 11.5 });
y -= 10;
y = paragraph(page, "Thank you for stocking Alder & Pine! Reorders ship within 5 business days. This line sheet is a fictional sample created to demonstrate PDF-to-CSV conversion.", y, { size: 9, color: MUTED });

await writeFile(new URL("../public/sample-wholesale-line-sheet.pdf", import.meta.url), await doc.save());
console.log("Wrote public/sample-wholesale-line-sheet.pdf");
