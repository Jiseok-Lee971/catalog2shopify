import { parseCsv, toCsvText } from "./csvParse.ts";

/**
 * Checks a Shopify product CSV against the rules in Shopify's help center
 * ("Using CSV files to import and export products") and fixes the problems
 * that have one safe answer. Everything runs in the browser.
 *
 * Errors are things Shopify rejects or imports wrongly. Warnings are things
 * that import but are probably not what the merchant wants.
 */

export type Severity = "error" | "warning";

export interface CheckIssue {
  rule: string;
  severity: Severity;
  title: string;
  detail: string;
  /** 1-based file lines; the header is line 1. Empty for file-level issues. */
  lines: number[];
  column?: string;
  /** A few offending values, to help find them in the file. */
  examples: string[];
  /** True when "Download fixed CSV" corrects every occurrence. */
  fixable: boolean;
}

export interface CheckResult {
  format: "current" | "legacy" | "mixed" | "unknown";
  dataRows: number;
  products: number;
  variants: number;
  issues: CheckIssue[];
  errorCount: number;
  warningCount: number;
  /** Corrected CSV, present when at least one fix was applied. */
  fixedCsv: string | null;
  fixesApplied: string[];
}

export const MAX_SHOPIFY_CSV_BYTES = 15 * 1024 * 1024;

type FieldKey =
  | "title"
  | "handle"
  | "description"
  | "vendor"
  | "productCategory"
  | "type"
  | "tags"
  | "published"
  | "status"
  | "sku"
  | "barcode"
  | "opt1Name"
  | "opt1Value"
  | "opt2Name"
  | "opt2Value"
  | "opt3Name"
  | "opt3Value"
  | "price"
  | "compareAt"
  | "cost"
  | "chargeTax"
  | "invTracker"
  | "invQty"
  | "invPolicy"
  | "weight"
  | "weightUnit"
  | "requiresShipping"
  | "fulfillment"
  | "imageUrl"
  | "imagePosition"
  | "imageAlt"
  | "variantImage"
  | "giftCard"
  | "seoTitle"
  | "seoDescription";

/**
 * Header spellings Shopify uses. The first spelling is the current template;
 * later ones are older templates Shopify still accepts for compatibility.
 */
const FIELDS: Record<FieldKey, string[]> = {
  title: ["Title"],
  handle: ["URL handle", "Handle"],
  description: ["Description", "Body (HTML)"],
  vendor: ["Vendor"],
  productCategory: ["Product category", "Product Category"],
  type: ["Type"],
  tags: ["Tags"],
  published: ["Published on online store", "Published"],
  status: ["Status"],
  sku: ["SKU", "Variant SKU"],
  barcode: ["Barcodes", "Barcode", "Variant Barcode"],
  opt1Name: ["Option1 name", "Option1 Name"],
  opt1Value: ["Option1 value", "Option1 Value"],
  opt2Name: ["Option2 name", "Option2 Name"],
  opt2Value: ["Option2 value", "Option2 Value"],
  opt3Name: ["Option3 name", "Option3 Name"],
  opt3Value: ["Option3 value", "Option3 Value"],
  price: ["Price", "Variant Price"],
  compareAt: ["Compare-at price", "Variant Compare At Price"],
  cost: ["Cost per item"],
  chargeTax: ["Charge tax", "Variant Taxable"],
  invTracker: ["Inventory tracker", "Variant Inventory Tracker"],
  invQty: ["Inventory quantity", "Variant Inventory Qty"],
  invPolicy: ["Continue selling when out of stock", "Variant Inventory Policy"],
  weight: ["Weight value (grams)", "Variant Grams"],
  weightUnit: ["Weight unit for display", "Variant Weight Unit"],
  requiresShipping: ["Requires shipping", "Variant Requires Shipping"],
  fulfillment: ["Fulfillment service", "Variant Fulfillment Service"],
  imageUrl: ["Product image URL", "Image Src"],
  imagePosition: ["Image position", "Image Position"],
  imageAlt: ["Image alt text", "Image Alt Text"],
  variantImage: ["Variant image URL", "Variant Image"],
  giftCard: ["Gift card", "Gift Card"],
  seoTitle: ["SEO title", "SEO Title"],
  seoDescription: ["SEO description", "SEO Description"],
};

/** Spellings that only exist in one template, used to tell them apart. */
const CURRENT_ONLY = new Set([
  "URL handle",
  "Description",
  "Published on online store",
  "SKU",
  "Barcodes",
  "Price",
  "Compare-at price",
  "Product image URL",
  "Option1 name",
  "Option1 value",
]);
const LEGACY_ONLY = new Set([
  "Handle",
  "Body (HTML)",
  "Published",
  "Variant SKU",
  "Variant Barcode",
  "Variant Price",
  "Variant Compare At Price",
  "Image Src",
  "Option1 Name",
  "Option1 Value",
]);

/** Other headers Shopify exports that this checker does not inspect. */
const OTHER_KNOWN_HEADERS = new Set(
  [
    "Collection",
    "Option1 LinkedTo",
    "Option2 LinkedTo",
    "Option3 LinkedTo",
    "Packed product length",
    "Packed product width",
    "Packed product height",
    "Packed product dimension unit",
    "Variant Tax Code",
    "Tax code",
    "Unit Price Total Measure",
    "Unit Price Total Measure Unit",
    "Unit Price Base Measure",
    "Unit Price Base Measure Unit",
  ].map((h) => h.toLowerCase())
);

function isOtherKnownHeader(header: string): boolean {
  const lower = header.toLowerCase();
  return (
    OTHER_KNOWN_HEADERS.has(lower) ||
    lower.includes("metafields.") ||
    lower.startsWith("google shopping") ||
    lower.startsWith("price / ") ||
    lower.startsWith("compare-at price / ") ||
    lower.startsWith("compare at price / ") ||
    lower.startsWith("included / ")
  );
}

const BOOLEAN_FIELDS: FieldKey[] = [
  "published",
  "chargeTax",
  "requiresShipping",
  "giftCard",
];

/** Fields that belong to a variant; a row with any of them is a variant row. */
const VARIANT_FIELDS: FieldKey[] = [
  "opt1Value",
  "opt2Value",
  "opt3Value",
  "sku",
  "barcode",
  "price",
  "compareAt",
  "cost",
  "invQty",
  "weight",
];

const MONTH_DATE =
  /^(\d{1,2}[-\s/](jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)|(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[-\s/]\d{1,4})$/i;
const SCIENTIFIC = /^\d+(\.\d+)?e\+?\d+$/i;

/** GS1 check digit test for GTIN-8, -12, -13 and -14. */
export function isValidGtin(code: string): boolean {
  if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) {
    return false;
  }
  const digits = code.split("").map(Number);
  const check = digits.pop() as number;
  let sum = 0;
  digits.reverse().forEach((d, i) => {
    sum += d * (i % 2 === 0 ? 3 : 1);
  });
  return (10 - (sum % 10)) % 10 === check;
}

/** Same rule as the converter's handles: lowercase letters, digits, hyphens. */
function toValidHandle(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

/**
 * Decodes file bytes. Shopify needs UTF-8; files saved by Excel on Windows
 * are often Windows-1252, which this re-reads so the text can be fixed.
 */
export function decodeCsvBytes(bytes: Uint8Array): {
  text: string;
  wasUtf8: boolean;
} {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { text, wasUtf8: true };
  } catch {
    const text = new TextDecoder("windows-1252").decode(bytes);
    return { text, wasUtf8: false };
  }
}

interface MoneyResult {
  ok: boolean;
  fixed?: string;
  negative?: boolean;
}

/**
 * Reads a money cell. Returns ok for a plain number, a fixed value when the
 * number is clear once symbols or separators are removed, and neither when
 * the cell can't be read as a price.
 */
function readMoney(raw: string, decimalCommaLikely: boolean): MoneyResult {
  const v = raw.trim();
  if (/^\d+(\.\d+)?$/.test(v)) return { ok: true };
  if (/^-\d+(\.\d+)?$/.test(v)) return { ok: false, negative: true };
  if (SCIENTIFIC.test(v)) return { ok: false };

  // Strip currency symbols, codes and spaces
  const stripped = v
    .replace(/^(usd|cad|aud|eur|gbp|nzd|krw|jpy)\s*/i, "")
    .replace(/\s*(usd|cad|aud|eur|gbp|nzd|krw|jpy)$/i, "")
    .replace(/[$€£¥₩\s]/g, "");

  if (/^\d+(\.\d+)?$/.test(stripped)) return { ok: false, fixed: stripped };
  // 1,299.00 or 12,345
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(stripped)) {
    return { ok: false, fixed: stripped.replace(/,/g, "") };
  }
  // 12,99 (decimal comma)
  if (decimalCommaLikely && /^\d+,\d{1,2}$/.test(stripped)) {
    return { ok: false, fixed: stripped.replace(",", ".") };
  }
  if (decimalCommaLikely && /^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(stripped)) {
    return { ok: false, fixed: stripped.replace(/\./g, "").replace(",", ".") };
  }
  return { ok: false };
}

const BOOLEAN_SYNONYMS: Record<string, string> = {
  yes: "true",
  y: "true",
  "1": "true",
  no: "false",
  n: "false",
  "0": "false",
};

const WEIGHT_UNIT_SYNONYMS: Record<string, string> = {
  g: "g",
  gr: "g",
  gram: "g",
  grams: "g",
  kg: "kg",
  kgs: "kg",
  kilogram: "kg",
  kilograms: "kg",
  lb: "lb",
  lbs: "lb",
  pound: "lb",
  pounds: "lb",
  oz: "oz",
  ounce: "oz",
  ounces: "oz",
};

export function checkShopifyCsv(
  text: string,
  file: { byteLength?: number; wasUtf8?: boolean } = {}
): CheckResult {
  const issues = new Map<string, CheckIssue>();
  const fixesApplied: string[] = [];
  let anyFix = false;
  let fixedRows: string[][] = [];

  const add = (
    rule: string,
    base: Omit<CheckIssue, "rule" | "lines" | "examples">,
    line?: number,
    example?: string
  ) => {
    let issue = issues.get(rule);
    if (!issue) {
      issue = { rule, ...base, lines: [], examples: [] };
      issues.set(rule, issue);
    }
    if (line !== undefined && !issue.lines.includes(line)) issue.lines.push(line);
    if (
      example !== undefined &&
      example !== "" &&
      issue.examples.length < 3 &&
      !issue.examples.includes(example)
    ) {
      issue.examples.push(example);
    }
    if (!base.fixable) issue.fixable = false;
    return issue;
  };
  const noteFix = (description: string) => {
    anyFix = true;
    if (!fixesApplied.includes(description)) fixesApplied.push(description);
  };

  // ---- File level --------------------------------------------------------
  if (file.byteLength !== undefined && file.byteLength > MAX_SHOPIFY_CSV_BYTES) {
    add("file-too-large", {
      severity: "error",
      title: "File is larger than 15 MB",
      detail:
        "Shopify rejects product CSV files over 15 MB. Split the file into smaller files, keeping all rows of one product in the same file.",
      fixable: false,
    });
  }
  if (file.wasUtf8 === false) {
    add("not-utf8", {
      severity: "error",
      title: "File is not saved as UTF-8",
      detail:
        "Shopify needs UTF-8. This file looks like it was saved by Excel in Windows encoding, so accented letters and symbols like ™ or é can turn into garbage. The fixed file is saved as UTF-8.",
      fixable: true,
    });
    noteFix("Saved the file as UTF-8");
  }

  const parsed = parseCsv(text);
  if (parsed.delimiter !== ",") {
    add("delimiter", {
      severity: "error",
      title:
        parsed.delimiter === ";"
          ? "Columns are separated by semicolons"
          : "Columns are separated by tabs",
      detail:
        "Shopify reads commas between columns. Excel uses semicolons in many European language settings. The fixed file uses commas.",
      fixable: true,
    });
    noteFix("Changed the column separator to commas");
  }
  if (parsed.unclosedQuoteLine !== null) {
    add(
      "unclosed-quote",
      {
        severity: "error",
        title: "A quoted cell never closes",
        detail:
          'A cell opens with a double quote (") but never closes it, so everything after it reads as one cell. Check the line shown for a missing quote, often in a description or a measurement like 12".',
        fixable: false,
      },
      parsed.unclosedQuoteLine
    );
  }
  for (const line of parsed.strayQuoteLines) {
    add(
      "stray-quote",
      {
        severity: "error",
        title: "Quote marks in the wrong place",
        detail:
          'A double quote appears inside a cell that isn\'t wrapped in quotes, or text follows a closing quote. Wrap the whole cell in quotes and double any quote inside it ("" ), or remove the quote. A spreadsheet app does this for you when it saves as CSV.',
        fixable: false,
      },
      line
    );
  }

  const rows = parsed.rows;
  const lines = parsed.rowLines;
  if (rows.length === 0 || rows[0].every((c) => c.trim() === "")) {
    add("empty", {
      severity: "error",
      title: "No header row found",
      detail: "The file is empty or its first line is blank. The first line must be the column headers.",
      fixable: false,
    });
    return finish();
  }

  // ---- Headers -----------------------------------------------------------
  const rawHeader = rows[0];
  const header = [...rawHeader];
  const fieldIndex = new Map<FieldKey, number>();
  const seenHeaders = new Map<string, number>();
  let currentHits = 0;
  let legacyHits = 0;
  const unknownHeaders: string[] = [];

  // Count template hints first, so a case fix can pick the right spelling
  for (const h of rawHeader) {
    const t = h.trim();
    if (CURRENT_ONLY.has(t)) currentHits++;
    if (LEGACY_ONLY.has(t)) legacyHits++;
  }
  const preferLegacy = legacyHits > currentHits;

  rawHeader.forEach((h, col) => {
    const trimmed = h.trim();
    if (trimmed === "") {
      return;
    }
    if (seenHeaders.has(trimmed)) {
      add(
        "duplicate-header",
        {
          severity: "error",
          title: "The same column header appears twice",
          detail:
            "Shopify can't tell which of the two columns to use. Delete or rename one of them.",
          fixable: false,
        },
        1,
        trimmed
      );
    }
    seenHeaders.set(trimmed, col);

    let matched: FieldKey | null = null;
    let exact = false;
    let fixTo = trimmed;
    for (const [key, spellings] of Object.entries(FIELDS) as [FieldKey, string[]][]) {
      if (spellings.includes(h)) {
        matched = key;
        exact = true;
        break;
      }
      const ci = spellings.filter((s) => s.toLowerCase() === trimmed.toLowerCase());
      if (ci.length > 0) {
        matched = key;
        // Use the spelling of the template the rest of the file follows
        fixTo = preferLegacy
          ? ci[ci.length - 1]
          : currentHits > 0
            ? spellings[0]
            : ci[0];
        break;
      }
    }

    if (!matched) {
      if (/^option[4-9]\s+(name|value)$/i.test(trimmed)) {
        add(
          "too-many-options",
          {
            severity: "error",
            title: "More than 3 options",
            detail:
              "A Shopify product can have at most 3 options (for example Color, Size, Material). Combine or drop the extra option columns.",
            fixable: false,
          },
          1,
          trimmed
        );
      } else if (!isOtherKnownHeader(trimmed)) {
        unknownHeaders.push(trimmed);
      }
      return;
    }

    if (!exact) {
      add(
        "header-spelling",
        {
          severity: "error",
          title: "Column headers with the wrong capitals or extra spaces",
          detail:
            "Shopify matches headers exactly, including capital letters, and a mismatch fails the import with a vague error. The fixed file uses Shopify's spelling.",
          fixable: true,
        },
        1,
        `${JSON.stringify(h)} → ${fixTo}`
      );
      header[col] = fixTo;
      noteFix("Corrected the spelling of column headers");
    }

    if (fieldIndex.has(matched)) {
      add(
        "same-field-twice",
        {
          severity: "error",
          title: "Two columns for the same field",
          detail:
            'The file has both the old and the new header for one field (for example "Barcode" and "Barcodes", or "Handle" and "URL handle"). Shopify fails a file with both. Keep one.',
          fixable: false,
        },
        1,
        `${rawHeader[fieldIndex.get(matched) as number].trim()} + ${trimmed}`
      );
      return;
    }
    fieldIndex.set(matched, col);
  });

  const format: CheckResult["format"] =
    currentHits > 0 && legacyHits > 0
      ? "mixed"
      : currentHits > 0
        ? "current"
        : legacyHits > 0
          ? "legacy"
          : "unknown";

  if (unknownHeaders.length > 0) {
    const issue = add("unknown-header", {
      severity: "warning",
      title: "Headers Shopify won't recognize",
      detail:
        "These columns don't match any Shopify product CSV header. Check the spelling against Shopify's template; Shopify won't import data from a column it doesn't recognize.",
      fixable: false,
    });
    issue.lines.push(1);
    issue.examples = unknownHeaders.slice(0, 5);
  }

  if (!fieldIndex.has("title")) {
    add("missing-title", {
      severity: "error",
      title: "No Title column",
      detail: "Title is the one column Shopify always requires. Add a column named Title.",
      fixable: false,
    });
  }

  const hasCol = (k: FieldKey) => fieldIndex.has(k);
  if ((hasCol("sku") || hasCol("weight")) && !(hasCol("opt1Name") && hasCol("opt1Value"))) {
    add("sku-without-options", {
      severity: "error",
      title: "SKU or weight column without Option1 columns",
      detail:
        "Shopify's rule: if the file has a SKU or weight column, it must also have Option1 name and Option1 value. Without them, Shopify replaces existing variants with a new default variant. Add both columns; for single-variant products use Title and Default Title.",
      fixable: false,
    });
  }

  // ---- Rows --------------------------------------------------------------
  const width = header.length;
  fixedRows = [header];
  const decimalCommaLikely = parsed.delimiter === ";";

  interface RowInfo {
    line: number;
    cells: string[];
    handle: string;
    isVariant: boolean;
  }
  const dataRows: RowInfo[] = [];

  for (let r = 1; r < rows.length; r++) {
    const line = lines[r];
    let cells = rows[r];

    if (cells.every((c) => c.trim() === "")) {
      add(
        "blank-row",
        {
          severity: "warning",
          title: "Blank rows",
          detail: "Empty rows do nothing at best. The fixed file leaves them out.",
          fixable: true,
        },
        line
      );
      noteFix("Removed blank rows");
      continue;
    }

    if (cells.length > width) {
      const extra = cells.slice(width);
      if (extra.every((c) => c.trim() === "")) {
        cells = cells.slice(0, width);
      } else {
        add(
          "row-too-long",
          {
            severity: "error",
            title: "Rows with more cells than headers",
            detail:
              "These rows have more cells than the header row, so values land under the wrong columns. Usually a comma inside a title or description wasn't wrapped in quotes.",
            fixable: false,
          },
          line
        );
      }
    } else if (cells.length < width) {
      // Shopify reads missing trailing cells as blank. A row broken by a
      // stray line break shows up as a row without a handle instead.
      cells = [...cells, ...Array(width - cells.length).fill("")];
    }

    cells = [...cells];
    const handleCol = fieldIndex.get("handle");
    const handle = handleCol !== undefined ? cells[handleCol].trim() : "";
    const isVariant = VARIANT_FIELDS.some((k) => {
      const c = fieldIndex.get(k);
      return c !== undefined && cells[c].trim() !== "";
    });
    dataRows.push({ line, cells, handle, isVariant });
  }

  if (dataRows.length === 0) {
    add("no-data", {
      severity: "error",
      title: "No product rows",
      detail: "The file has headers but no product rows below them.",
      fixable: false,
    });
  }

  const get = (row: RowInfo, k: FieldKey): string => {
    const c = fieldIndex.get(k);
    return c === undefined ? "" : row.cells[c];
  };
  const set = (row: RowInfo, k: FieldKey, value: string) => {
    const c = fieldIndex.get(k);
    if (c !== undefined) row.cells[c] = value;
  };

  // ---- Handles -----------------------------------------------------------
  const handleCol = fieldIndex.get("handle");
  if (handleCol === undefined) {
    const untitled = dataRows.filter((r) => get(r, "title").trim() === "");
    if (untitled.length > 0) {
      for (const r of untitled) {
        add(
          "missing-handle-column",
          {
            severity: "error",
            title: "No URL handle column, but some rows have no Title",
            detail:
              "Shopify groups variant rows by URL handle. Without that column, rows with no Title can't be attached to a product. Add a URL handle column and repeat the product's handle on each of its rows.",
            fixable: false,
          },
          r.line
        );
      }
    }
  } else {
    const handleFix = new Map<string, string>();
    const fixedTargets = new Map<string, string>();
    const rawHandles = Array.from(new Set(dataRows.map((r) => r.handle).filter(Boolean)));
    const validSet = new Set(rawHandles.filter((h) => /^[a-z0-9-]+$/.test(h)));
    for (const raw of rawHandles) {
      if (/^[a-z0-9-]+$/.test(raw)) continue;
      const fixed = toValidHandle(raw);
      const clash =
        fixed === "" ||
        validSet.has(fixed) ||
        (fixedTargets.has(fixed) && fixedTargets.get(fixed) !== raw);
      if (!clash) {
        handleFix.set(raw, fixed);
        fixedTargets.set(fixed, raw);
      }
    }

    let lastHandle = "";
    const closedHandles = new Set<string>();
    for (const r of dataRows) {
      const rawCell = r.cells[handleCol];
      if (r.handle === "") {
        add(
          "empty-handle",
          {
            severity: "error",
            title: "Rows without a URL handle",
            detail:
              "Every row needs the product's URL handle; it's how Shopify knows which product a variant or image belongs to. Copy the handle from the product's first row.",
            fixable: false,
          },
          r.line
        );
        continue;
      }
      if (!/^[a-z0-9-]+$/.test(r.handle)) {
        const fixed = handleFix.get(r.handle);
        add(
          "bad-handle",
          {
            severity: "error",
            title: "URL handles with spaces, capitals or symbols",
            detail:
              "Handles may only contain lowercase letters, numbers and hyphens. The fixed file converts them, for example Tote Bag (Black) → tote-bag-black, the same way on every row of a product.",
            fixable: fixed !== undefined,
          },
          r.line,
          r.handle
        );
        if (fixed !== undefined) {
          r.handle = fixed;
          r.cells[handleCol] = fixed;
          noteFix("Converted URL handles to lowercase letters, numbers and hyphens");
        }
      } else if (rawCell !== r.handle) {
        r.cells[handleCol] = r.handle;
      }

      if (r.handle !== lastHandle) {
        if (closedHandles.has(r.handle)) {
          add(
            "split-product",
            {
              severity: "warning",
              title: "One product's rows are split up",
              detail:
                "Rows with the same handle should sit together. Here other products' rows come between them, which makes the file hard to check and can make Shopify treat the later rows differently. Sort the file by handle.",
              fixable: false,
            },
            r.line,
            r.handle
          );
        }
        if (lastHandle) closedHandles.add(lastHandle);
        lastHandle = r.handle;
      }
    }
  }

  // ---- Products ----------------------------------------------------------
  const groups = new Map<string, RowInfo[]>();
  dataRows.forEach((r, i) => {
    const key = handleCol === undefined ? `row-${i}` : r.handle || `row-${i}`;
    const list = groups.get(key) ?? [];
    list.push(r);
    groups.set(key, list);
  });

  const skuLines = new Map<string, number[]>();
  let variantCount = 0;

  const optionKeys: [FieldKey, FieldKey][] = [
    ["opt1Name", "opt1Value"],
    ["opt2Name", "opt2Value"],
    ["opt3Name", "opt3Value"],
  ];

  for (const groupRows of groups.values()) {
    const first = groupRows[0];
    if (hasCol("title") && get(first, "title").trim() === "") {
      add(
        "missing-title-value",
        {
          severity: "error",
          title: "Products whose first row has no Title",
          detail:
            "Shopify reads product details (Title, Description, Vendor, Tags) from the first row of each handle. Put the Title on that row.",
          fixable: false,
        },
        first.line,
        first.handle
      );
    }

    // Tags
    const tagCell = get(first, "tags");
    if (tagCell) {
      const tagCount = tagCell.split(",").filter((t) => t.trim()).length;
      if (tagCount > 250) {
        add(
          "too-many-tags",
          {
            severity: "error",
            title: "More than 250 tags on a product",
            detail: "Shopify allows up to 250 tags per product.",
            fixable: false,
          },
          first.line,
          first.handle
        );
      }
    }

    const variants = groupRows.filter((r) => r.isVariant);
    variantCount += variants.length || 1;

    // Options
    optionKeys.forEach(([nameKey, valueKey], idx) => {
      if (!hasCol(valueKey)) return;
      const firstName = get(first, nameKey).trim();
      const anyValue = variants.some((v) => get(v, valueKey).trim() !== "");

      if (anyValue && firstName === "") {
        add(
          "option-name-missing",
          {
            severity: "error",
            title: "Option values without an option name",
            detail: `Variants have Option${idx + 1} values but the product's first row has no Option${idx + 1} name. Put the name (for example Size) on the first row.`,
            fixable: false,
          },
          first.line,
          first.handle
        );
      }

      if (firstName !== "") {
        // Every variant needs a value for every option the product has
        for (const v of variants) {
          if (get(v, valueKey).trim() === "") {
            add(
              "option-value-missing",
              {
                severity: "error",
                title: "Variants missing an option value",
                detail:
                  "When a product has an option such as Size, every variant row needs a value for it. Fill in the blank option values.",
                fixable: false,
              },
              v.line,
              first.handle
            );
          }
        }
        // Later rows with a different option name
        for (const v of groupRows.slice(1)) {
          const n = get(v, nameKey).trim();
          if (n !== "" && n !== firstName) {
            add(
              "option-name-mismatch",
              {
                severity: "warning",
                title: "Option names that change between rows",
                detail:
                  "A later row names the option differently from the first row (for example Colour vs Color). Shopify uses the first row's name. The fixed file uses the first row's name on every row.",
                fixable: true,
              },
              v.line,
              `${firstName} / ${n}`
            );
            set(v, nameKey, firstName);
            noteFix("Made option names match the product's first row");
          }
        }
      }

      // Values: trim spaces and make spellings consistent within a product
      const spelling = new Map<string, string>();
      for (const v of variants) {
        const raw = get(v, valueKey);
        const trimmed = raw.trim();
        if (trimmed === "") continue;
        if (MONTH_DATE.test(trimmed) || /^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
          add(
            "date-option",
            {
              severity: "warning",
              title: "Option values that look like dates",
              detail:
                "Excel turns sizes like 1-2 or 10-12 into dates (2-Jan, Oct-12). Check these against the supplier's list and retype them.",
              fixable: false,
            },
            v.line,
            trimmed
          );
        }
        const key = trimmed.toLowerCase().replace(/\s+/g, " ");
        const canonical = spelling.get(key);
        if (canonical === undefined) {
          spelling.set(key, trimmed);
          if (raw !== trimmed) {
            add(
              "option-value-spaces",
              {
                severity: "warning",
                title: "Spaces before or after option values",
                detail:
                  '"Navy " and "Navy" can show up as two different choices. The fixed file removes the extra spaces.',
                fixable: true,
              },
              v.line,
              JSON.stringify(raw)
            );
            set(v, valueKey, trimmed);
            noteFix("Removed spaces around option values");
          }
        } else if (canonical !== raw) {
          if (canonical !== trimmed) {
            add(
              "option-value-case",
              {
                severity: "warning",
                title: "The same option value spelled two ways",
                detail:
                  'Within one product, values like "Navy" and "navy" become separate choices. The fixed file uses the first spelling for all of them.',
                fixable: true,
              },
              v.line,
              `${canonical} / ${trimmed}`
            );
            noteFix("Made option value spellings consistent within each product");
          } else {
            add(
              "option-value-spaces",
              {
                severity: "warning",
                title: "Spaces before or after option values",
                detail:
                  '"Navy " and "Navy" can show up as two different choices. The fixed file removes the extra spaces.',
                fixable: true,
              },
              v.line,
              JSON.stringify(raw)
            );
            noteFix("Removed spaces around option values");
          }
          set(v, valueKey, canonical);
        }
      }
    });

    // Duplicate option combinations
    if (variants.length > 1 && optionKeys.some(([, vk]) => hasCol(vk))) {
      const combos = new Map<string, number>();
      for (const v of variants) {
        const combo = optionKeys
          .map(([, vk]) => get(v, vk).trim().toLowerCase())
          .join(" / ");
        if (combo.replace(/[ /]/g, "") === "") continue;
        if (combos.has(combo)) {
          add(
            "duplicate-variant",
            {
              severity: "error",
              title: "Two variants with the same options",
              detail:
                "Each variant of a product needs a unique combination of option values. Two rows with the same Color and Size cause an error or a skipped row. Give one of them a different value or delete it.",
              fixable: false,
            },
            v.line,
            `${first.handle}: ${optionKeys
              .map(([, vk]) => get(v, vk).trim())
              .filter(Boolean)
              .join(" / ")}`
          );
        } else {
          combos.set(combo, v.line);
        }
      }
    }

    if (
      variants.length > 1 &&
      optionKeys.every(([, vk]) => !hasCol(vk) || variants.every((v) => get(v, vk).trim() === ""))
    ) {
      for (const v of variants.slice(1)) {
        add(
          "variants-without-options",
          {
            severity: "error",
            title: "Several variant rows but no option values",
            detail:
              "A product has more than one variant row (with its own SKU or price) but no option values to tell them apart. Add an option such as Size or Color with a different value on each row.",
            fixable: false,
          },
          v.line,
          first.handle
        );
      }
    }

    // ---- Variant cells -----------------------------------------------------
    for (const v of variants) {
      // Prices
      const moneyFields: [FieldKey, string][] = [
        ["price", "Price"],
        ["compareAt", "Compare-at price"],
        ["cost", "Cost per item"],
      ];
      for (const [k, label] of moneyFields) {
        const raw = get(v, k);
        if (raw.trim() === "") continue;
        if (/^\d+(\.\d+)?$/.test(raw.trim())) {
          if (raw !== raw.trim()) set(v, k, raw.trim());
          continue;
        }
        const m = readMoney(raw, decimalCommaLikely);
        if (m.ok) continue;
        if (m.negative) {
          add(
            "negative-price",
            {
              severity: "error",
              title: "Negative prices",
              detail: "Prices and costs can't be negative.",
              fixable: false,
              column: label,
            },
            v.line,
            raw
          );
        } else if (m.fixed !== undefined) {
          add(
            "price-format",
            {
              severity: "error",
              title: "Prices with currency symbols or separators",
              detail:
                "Shopify wants the number only, like 1299.00: no $ or €, no currency code, no thousands separator. The fixed file keeps just the number.",
              fixable: true,
            },
            v.line,
            raw
          );
          set(v, k, m.fixed);
          noteFix("Removed currency symbols and separators from prices");
        } else {
          add(
            "price-unreadable",
            {
              severity: "error",
              title: "Prices that aren't numbers",
              detail:
                "These price cells can't be read as a number (for example TBD, a range, or 1.2E+03). Replace them with a plain number like 24.00.",
              fixable: false,
            },
            v.line,
            raw
          );
        }
      }

      const price = get(v, "price").trim();
      if (hasCol("price") && price === "") {
        add(
          "price-missing",
          {
            severity: "warning",
            title: "Variants with no price",
            detail:
              "Shopify sets a blank price to 0.00, so an active product would sell for free. Fill in the price, or keep the product as draft until you do.",
            fixable: false,
          },
          v.line,
          first.handle
        );
      }
      const compareAt = get(v, "compareAt").trim();
      if (
        /^\d+(\.\d+)?$/.test(price) &&
        /^\d+(\.\d+)?$/.test(compareAt) &&
        Number(compareAt) > 0 &&
        Number(compareAt) <= Number(price)
      ) {
        add(
          "compare-at-low",
          {
            severity: "warning",
            title: "Compare-at price not higher than the price",
            detail:
              "Compare-at price is the crossed-out \"was\" price. If it isn't higher than Price, no sale shows. Clear it, or check whether the two columns are swapped.",
            fixable: false,
          },
          v.line,
          `${price} / ${compareAt}`
        );
      }

      // SKU
      const sku = get(v, "sku").trim();
      if (sku) {
        if (SCIENTIFIC.test(sku)) {
          add(
            "sku-scientific",
            {
              severity: "error",
              title: "SKUs turned into scientific notation",
              detail:
                "A spreadsheet changed long numeric SKUs into a form like 1.23E+11 and the digits are gone. Copy the SKUs again from the supplier's file and format the column as Text before pasting.",
              fixable: false,
            },
            v.line,
            sku
          );
        }
        const list = skuLines.get(sku) ?? [];
        list.push(v.line);
        skuLines.set(sku, list);
      }

      // Barcodes (the current template allows several, separated by ;)
      const barcodeCell = get(v, "barcode");
      if (barcodeCell.trim()) {
        const parts = barcodeCell.split(";").map((p) => p.trim());
        let changed = false;
        const fixedParts = parts.map((code) => {
          if (code === "") return code;
          if (SCIENTIFIC.test(code)) {
            add(
              "barcode-scientific",
              {
                severity: "error",
                title: "Barcodes turned into scientific notation",
                detail:
                  "A spreadsheet changed barcodes into a form like 7.4101E+11 and the digits are gone. They can't be recovered from this file; copy them again from the supplier's list with the column formatted as Text.",
                fixable: false,
              },
              v.line,
              code
            );
            return code;
          }
          let c = code;
          if (/^\d+\.0+$/.test(c)) {
            c = c.replace(/\.0+$/, "");
            add(
              "barcode-decimal",
              {
                severity: "error",
                title: "Barcodes ending in .0",
                detail:
                  "A spreadsheet stored barcodes as decimal numbers, adding .0 at the end. The fixed file removes it.",
                fixable: true,
              },
              v.line,
              code
            );
            noteFix("Removed .0 from the end of barcodes");
          }
          if (/^\d+$/.test(c)) {
            if (isValidGtin(c)) {
              if (c !== code) changed = true;
              return c;
            }
            for (const len of [8, 12, 13, 14]) {
              if (c.length < len && len - c.length <= 2) {
                const padded = c.padStart(len, "0");
                if (isValidGtin(padded)) {
                  add(
                    "barcode-leading-zero",
                    {
                      severity: "error",
                      title: "Barcodes that lost their leading zeros",
                      detail:
                        "Excel drops the zeros at the start of UPCs and EANs, so 007410091201 becomes 7410091201 and no longer scans or matches in Google Shopping. The fixed file adds the zeros back where the check digit confirms the full barcode.",
                      fixable: true,
                    },
                    v.line,
                    code
                  );
                  noteFix("Restored leading zeros on barcodes");
                  changed = true;
                  return padded;
                }
              }
            }
            if ([8, 12, 13, 14].includes(c.length)) {
              add(
                "barcode-check-digit",
                {
                  severity: "warning",
                  title: "Barcodes that fail the check digit",
                  detail:
                    "The last digit of a UPC or EAN is a check digit, and these don't add up. A digit may have been mistyped. Compare them with the supplier's list.",
                  fixable: false,
                },
                v.line,
                code
              );
            } else {
              add(
                "barcode-length",
                {
                  severity: "warning",
                  title: "Numeric barcodes with an unusual length",
                  detail:
                    "UPCs have 12 digits, EANs 13 and GTIN-14s 14. These numeric codes have a different length, so digits may be missing. Ignore this if the column holds your own internal codes.",
                  fixable: false,
                },
                v.line,
                code
              );
            }
          }
          if (c !== code) changed = true;
          return c;
        });
        if (changed) set(v, "barcode", fixedParts.join(";"));
      }

      // Weight
      const weight = get(v, "weight").trim();
      if (weight && !/^\d+(\.\d+)?$/.test(weight)) {
        const m = weight.match(/^(\d+(\.\d+)?)\s*(g|gr|gram|grams)$/i);
        if (m) {
          add(
            "weight-format",
            {
              severity: "error",
              title: "Weights with a unit in the cell",
              detail:
                "The weight column takes the number of grams only, like 250. The fixed file removes the unit.",
              fixable: true,
            },
            v.line,
            weight
          );
          set(v, "weight", m[1]);
          noteFix("Removed units from the weight column");
        } else {
          add(
            "weight-unreadable",
            {
              severity: "error",
              title: "Weights that aren't a number of grams",
              detail:
                "The weight column takes grams as a plain number, like 250. Convert other units to grams (1 lb = 453.6 g, 1 oz = 28.35 g, 1 kg = 1000 g).",
              fixable: false,
            },
            v.line,
            weight
          );
        }
      }

      // Inventory quantity
      const qty = get(v, "invQty").trim();
      if (qty && !/^-?\d+$/.test(qty)) {
        add(
          "qty-format",
          {
            severity: "error",
            title: "Inventory quantities that aren't whole numbers",
            detail: "Inventory quantity must be a whole number, like 12.",
            fixable: false,
          },
          v.line,
          qty
        );
      }
    }

    // ---- Value lists (checked on every row that has them) -------------------
    for (const r of groupRows) {
      for (const k of BOOLEAN_FIELDS) {
        const raw = get(r, k);
        const t = raw.trim().toLowerCase();
        if (t === "" || t === "true" || t === "false") {
          if (raw !== raw.trim()) set(r, k, raw.trim());
          continue;
        }
        const syn = BOOLEAN_SYNONYMS[t];
        add(
          syn ? "boolean-synonym" : "boolean-invalid",
          syn
            ? {
                severity: "error",
                title: "Yes/No values where Shopify expects true/false",
                detail:
                  "Columns such as Published, Charge tax and Requires shipping take true or false. The fixed file converts yes/no and 1/0.",
                fixable: true,
              }
            : {
                severity: "error",
                title: "Values that should be true or false",
                detail:
                  "Columns such as Published, Charge tax, Requires shipping and Gift card take only true or false.",
                fixable: false,
              },
          r.line,
          raw
        );
        if (syn) {
          set(r, k, syn);
          noteFix("Converted yes/no values to true/false");
        }
      }

      const status = get(r, "status");
      const st = status.trim().toLowerCase();
      if (status.trim() !== "") {
        if (["active", "draft", "archived"].includes(st)) {
          if (status !== st) {
            add(
              "status-case",
              {
                severity: "warning",
                title: "Status values with capitals or spaces",
                detail:
                  "Shopify's values are active, draft and archived in lowercase. The fixed file lowercases them.",
                fixable: true,
              },
              r.line,
              status
            );
            set(r, "status", st);
            noteFix("Lowercased Status values");
          }
        } else {
          add(
            "status-invalid",
            {
              severity: "error",
              title: "Status values Shopify doesn't accept",
              detail:
                "Status must be active, draft or archived. Use draft to check products before they go live.",
              fixable: false,
            },
            r.line,
            status
          );
        }
      }

      const policy = get(r, "invPolicy");
      const pt = policy.trim().toLowerCase();
      if (pt !== "") {
        if (pt === "deny" || pt === "continue") {
          if (policy !== pt) set(r, "invPolicy", pt);
        } else {
          add(
            "policy-invalid",
            {
              severity: "error",
              title: "Out-of-stock values Shopify doesn't accept",
              detail:
                "Continue selling when out of stock (Variant Inventory Policy) takes deny (stop selling) or continue (keep selling).",
              fixable: false,
            },
            r.line,
            policy
          );
        }
      }

      const tracker = get(r, "invTracker").trim().toLowerCase();
      if (tracker && !["shopify", "shipwire", "amazon_marketplace_web"].includes(tracker)) {
        add(
          "tracker-invalid",
          {
            severity: "warning",
            title: "Unknown inventory tracker",
            detail:
              "Inventory tracker takes shopify (Shopify tracks stock), shipwire, amazon_marketplace_web, or blank for untracked.",
            fixable: false,
          },
          r.line,
          get(r, "invTracker")
        );
      }

      const unit = get(r, "weightUnit");
      const ut = unit.trim().toLowerCase();
      if (ut !== "") {
        const fixedUnit = WEIGHT_UNIT_SYNONYMS[ut];
        if (fixedUnit === undefined) {
          add(
            "weight-unit-invalid",
            {
              severity: "error",
              title: "Weight units Shopify doesn't accept",
              detail: "The weight unit must be g, kg, lb or oz.",
              fixable: false,
            },
            r.line,
            unit
          );
        } else if (fixedUnit !== unit) {
          add(
            "weight-unit-format",
            {
              severity: "error",
              title: "Weight units spelled out",
              detail:
                "The weight unit must be exactly g, kg, lb or oz. The fixed file converts spellings like grams, lbs and Ounces.",
              fixable: true,
            },
            r.line,
            unit
          );
          set(r, "weightUnit", fixedUnit);
          noteFix("Converted weight units to g, kg, lb or oz");
        }
      }

      const fulfillment = get(r, "fulfillment").trim();
      if (fulfillment && fulfillment.toLowerCase() !== "manual") {
        add(
          "fulfillment-custom",
          {
            severity: "warning",
            title: "Fulfillment service other than manual",
            detail:
              "Any fulfillment service other than manual must already be set up in your Shopify admin, written as its lowercase handle. Otherwise the import fails for these rows.",
            fixable: false,
          },
          r.line,
          fulfillment
        );
      }

      // Images
      for (const k of ["imageUrl", "variantImage"] as FieldKey[]) {
        const url = get(r, k).trim();
        if (!url) continue;
        if (/^(file:|[a-z]:\\|\/users\/|\/home\/|\\\\)/i.test(url) || !/^[a-z]+:\/\//i.test(url)) {
          add(
            "image-local",
            {
              severity: "error",
              title: "Image paths that aren't web addresses",
              detail:
                "Shopify downloads each image from its URL during the import, so it needs a public web address starting with https://. Upload the images first (for example to Shopify Files) and use those URLs.",
              fixable: false,
            },
            r.line,
            url
          );
          continue;
        }
        if (/^http:\/\//i.test(url)) {
          add(
            "image-http",
            {
              severity: "warning",
              title: "Image URLs without https",
              detail:
                "Some servers refuse plain http downloads. Use the https:// version of the image URL if the site has one.",
              fixable: false,
            },
            r.line,
            url
          );
        }
        if (/_(thumb|small|medium)\.[a-z]+(\?|$)/i.test(url)) {
          add(
            "image-thumb",
            {
              severity: "warning",
              title: "Image file names ending in _thumb, _small or _medium",
              detail:
                "Shopify's help says image file names must not include _thumb, _small or _medium. Rename or use the full-size image.",
              fixable: false,
            },
            r.line,
            url
          );
        }
        if (/\s/.test(url)) {
          add(
            "image-space",
            {
              severity: "warning",
              title: "Spaces in image URLs",
              detail:
                "Spaces break image downloads. The fixed file writes them as %20.",
              fixable: true,
            },
            r.line,
            url
          );
          set(r, k, url.replace(/\s/g, "%20"));
          noteFix("Encoded spaces in image URLs");
        }
      }

      // Length limits
      const limits: [FieldKey, number, string][] = [
        ["seoTitle", 70, "SEO title"],
        ["seoDescription", 320, "SEO description"],
        ["imageAlt", 512, "Image alt text"],
      ];
      for (const [k, max, label] of limits) {
        const value = get(r, k);
        if (value.length > max) {
          add(
            `too-long-${k}`,
            {
              severity: "warning",
              title: `${label} longer than ${max} characters`,
              detail: `Shopify's limit for ${label} is ${max} characters; search engines cut it off anyway. Shorten it.`,
              fixable: false,
            },
            r.line,
            `${value.slice(0, 40)}…`
          );
        }
      }
    }
  }

  for (const [sku, skuRows] of skuLines) {
    if (skuRows.length > 1) {
      for (const line of skuRows) {
        add(
          "duplicate-sku",
          {
            severity: "warning",
            title: "The same SKU on more than one variant",
            detail:
              "Shopify imports duplicate SKUs, but inventory apps, suppliers' order forms and reports match on SKU, so two variants sharing one causes mix-ups. Give each variant its own SKU.",
            fixable: false,
          },
          line,
          sku
        );
      }
    }
  }

  for (const r of dataRows) fixedRows.push(r.cells);

  return finish(groups.size, variantCount, format);

  function finish(
    products = 0,
    variants = 0,
    fmt: CheckResult["format"] = "unknown"
  ): CheckResult {
    const list = Array.from(issues.values()).map((i) => ({
      ...i,
      lines: [...i.lines].sort((a, b) => a - b),
    }));
    list.sort((a, b) =>
      a.severity === b.severity ? 0 : a.severity === "error" ? -1 : 1
    );
    const canFix = anyFix && fixedRows.length > 1;
    return {
      format: fmt,
      dataRows: Math.max(0, fixedRows.length - 1),
      products,
      variants,
      issues: list,
      errorCount: list.filter((i) => i.severity === "error").length,
      warningCount: list.filter((i) => i.severity === "warning").length,
      fixedCsv: canFix ? `﻿${toCsvText(fixedRows)}` : null,
      fixesApplied: canFix ? fixesApplied : [],
    };
  }
}
