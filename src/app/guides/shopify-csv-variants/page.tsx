import type { Metadata } from "next";
import Link from "next/link";
import GuideLayout, { GuideNote, GuideTable, guideMetadata } from "@/components/GuideLayout";
import { getGuide } from "@/lib/guides";

const guide = getGuide("shopify-csv-variants");

export const metadata: Metadata = guideMetadata(guide);

export default function ShopifyCsvVariantsGuide() {
  return (
    <GuideLayout guide={guide}>
      <p>
        A dripper that comes in two finishes and two sizes should be one
        product in Shopify with four variants, not four separate products. In
        a CSV, the only thing that ties those rows together is the URL handle.
        Get that and the option columns right and the import is predictable.
      </p>

      <h2>The rule: one row per variant, same handle</h2>
      <p>
        Every variant gets its own row. Rows that share the same{" "}
        <strong>URL handle</strong> are imported as one product. The handle is
        the lowercase, hyphenated name that ends up in the product URL, for
        example <code>kyoto-ceramic-pour-over-dripper</code>.
      </p>
      <ul>
        <li>
          <strong>Product fields go on the first row only.</strong> Title,
          Description, Vendor, Type, Tags and Status describe the whole
          product. You can leave them blank on the rows that follow.
        </li>
        <li>
          <strong>Option names go on the first row.</strong> Set{" "}
          <code>Option1 name</code> to something like Finish and{" "}
          <code>Option2 name</code> to Size.
        </li>
        <li>
          <strong>Option values, SKU, prices and barcode go on every
          row.</strong> These belong to the variant, so each row needs its own.
        </li>
      </ul>

      <h2>Example</h2>
      <p>
        Here are the four variant rows for the dripper, trimmed to the
        columns that matter for variants:
      </p>
      <GuideTable
        head={["Title", "URL handle", "Option1 name", "Option1 value", "Option2 name", "Option2 value", "SKU", "Price"]}
        rows={[
          ["Kyoto Ceramic Pour-Over Dripper", "kyoto-ceramic-pour-over-dripper", "Finish", "Matte White", "Size", "1-2 Cup", "00340-WHT-S", "33.00"],
          ["", "kyoto-ceramic-pour-over-dripper", "", "Matte White", "", "3-4 Cup", "00340-WHT-L", "39.00"],
          ["", "kyoto-ceramic-pour-over-dripper", "", "Raw Terracotta", "", "1-2 Cup", "00340-TER-S", "33.00"],
          ["", "kyoto-ceramic-pour-over-dripper", "", "Raw Terracotta", "", "3-4 Cup", "00340-TER-L", "39.00"],
        ]}
        mono={[1, 6]}
        nowrap
      />
      <p>
        This is the same structure CatalogToCSV produced for the dripper on
        page 1 of our{" "}
        <a href="/sample-wholesale-line-sheet.pdf" target="_blank" rel="noopener">
          sample line sheet
        </a>
        .
      </p>

      <h2>Products with no variants</h2>
      <p>
        A product that comes in only one version still needs an option. Use{" "}
        <code>Title</code> as the option name and <code>Default Title</code>{" "}
        as the value. That is Shopify&apos;s own convention for a single
        variant product, and it keeps the import from guessing.
      </p>

      <h2>Which price goes where</h2>
      <GuideTable
        head={["Column", "What to put in it"]}
        rows={[
          ["Price", "What your customer pays"],
          ["Compare-at price", "A higher crossed-out price, if you show a sale. Leave blank otherwise."],
          ["Cost per item", "What you pay the supplier. Shopify uses it for margin reports; customers never see it."],
        ]}
        mono={[0]}
      />
      <p>
        On a wholesale price list, the supplier price goes in Cost per item.
        If the supplier lists an MSRP you can use it as Price, or apply your
        own markup to the cost.
      </p>

      <h2>Mistakes that split or duplicate variants</h2>
      <ul>
        <li>
          <strong>Handles that don&apos;t match exactly.</strong>{" "}
          <code>dripper</code> and <code>dripper-1</code> are two products.
          Copy the handle down the rows instead of retyping it.
        </li>
        <li>
          <strong>Inconsistent option values.</strong> &quot;Navy&quot;,
          &quot;navy&quot; and &quot;Navy &quot; with a trailing space can show
          up as different choices.
        </li>
        <li>
          <strong>Two rows with the same option combination.</strong> Each
          variant needs a unique set of values, such as Matte White and 1-2
          Cup. Two rows with both values identical will cause an error or a
          skipped row.
        </li>
        <li>
          <strong>Option names on later rows that differ from the first
          row.</strong> Keep them on the first row only, or make them
          identical on every row.
        </li>
        <li>
          <strong>Spreadsheet edits that change values.</strong> Excel can
          turn a size like 1-2 into a date and strip zeros from barcodes. See{" "}
          <Link href="/guides/shopify-csv-barcode-leading-zeros">
            why barcodes lose their leading zeros
          </Link>
          .
        </li>
      </ul>

      <p>
        To catch these before you import, run the file through our free{" "}
        <Link href="/shopify-csv-checker">Shopify CSV checker</Link>. It
        reports split handles, missing option values and duplicate variants
        line by line.
      </p>

      <GuideNote>
        <p>
          <strong>Import as Draft first.</strong> Set Status to{" "}
          <code>draft</code> so nothing appears in your store until you have
          checked the products and added photos. You can import in the Shopify
          admin under Products, using the Import button.
        </p>
      </GuideNote>

      <h2>Getting the rows from a supplier PDF</h2>
      <p>
        The slow part is usually not the format but the typing: reading each
        color and size out of a PDF and building the rows by hand. If you are
        starting from a line sheet, read{" "}
        <Link href="/guides/wholesale-line-sheet-to-shopify">
          how to add products from a wholesale line sheet
        </Link>
        , or let CatalogToCSV build the rows for you.
      </p>
    </GuideLayout>
  );
}
