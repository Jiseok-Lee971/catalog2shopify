import type { Metadata } from "next";
import Link from "next/link";
import GuideLayout, { GuideNote, GuideTable, guideMetadata } from "@/components/GuideLayout";
import { getGuide } from "@/lib/guides";

const guide = getGuide("wholesale-line-sheet-to-shopify");

export const metadata: Metadata = guideMetadata(guide);

export default function LineSheetToShopifyGuide() {
  return (
    <GuideLayout guide={guide}>
      <p>
        A line sheet is the document a brand sends to stores: product names,
        style codes, colors, sizes, wholesale prices and usually a suggested
        retail price. It is written for buyers, not for Shopify, so getting it
        into your store means turning each product into rows of a product CSV.
        This guide walks through that, field by field.
      </p>

      <h2>Where each line sheet field goes</h2>
      <GuideTable
        head={["On the line sheet", "Shopify CSV column", "Notes"]}
        rows={[
          ["Product or style name", "Title", "First row of the product only"],
          ["Style, item or product code", "SKU", "One per variant; copy it exactly"],
          ["Color, size, finish", "Option1 / Option2 name and value", "One row per combination"],
          ["Wholesale price", "Cost per item", "What you pay; not shown to customers"],
          ["MSRP or suggested retail", "Price", "Or your own markup on cost"],
          ["UPC, EAN or barcode", "Barcode", "Keep leading zeros"],
          ["Weight", "Weight value (grams)", "Convert oz or lb to grams"],
          ["Brand", "Vendor", "First row of the product only"],
        ]}
        mono={[1]}
      />
      <p>
        Every variant row also needs the same <code>URL handle</code> so
        Shopify knows the rows belong to one product. The details are in{" "}
        <Link href="/guides/shopify-csv-variants">
          how to import variants with a Shopify CSV
        </Link>
        .
      </p>

      <h2>Tiered pricing: which price is your cost?</h2>
      <p>
        Many line sheets list more than one price, for example{" "}
        <em>$14.25 each for 6-23 pieces, $12.00 for 24+</em>. Unless you are
        actually ordering at the bulk tier, use the price for the smallest
        quantity you can order as your cost. Using the bulk price makes your
        margins look better than they are.
      </p>

      <h2>Lines that are not products</h2>
      <p>
        Line sheets mix products with order information. None of these should
        become a product row:
      </p>
      <ul>
        <li>Opening order minimums and reorder minimums</li>
        <li>Freight, shipping and handling terms</li>
        <li>Payment terms such as Net 30</li>
        <li>Trade show booth numbers and contact details</li>
        <li>Display fixtures or samples marked not for resale</li>
      </ul>

      <h2>Doing it by hand</h2>
      <ol>
        <li>
          In the Shopify admin, open <strong>Products</strong>, click{" "}
          <strong>Import</strong>, and download the sample CSV so you start
          with the right columns.
        </li>
        <li>
          Add one row per variant using the mapping above. Fill product fields
          on the first row of each product only.
        </li>
        <li>
          Set Status to <code>draft</code> for every product.
        </li>
        <li>
          Check the barcode and SKU columns in a text editor before you
          import. Spreadsheets tend to strip leading zeros; see{" "}
          <Link href="/guides/shopify-csv-barcode-leading-zeros">
            why barcodes lose their leading zeros
          </Link>
          .
        </li>
        <li>Import the file and review the products in the admin.</li>
      </ol>
      <p>
        For a 3-page line sheet with a dozen products this is an hour or two
        of careful typing. For a 40-page catalog it is most of a day, and the
        errors tend to show up later as wrong prices or missing variants.
      </p>

      <h2>Doing it with CatalogToCSV</h2>
      <p>
        Upload the PDF and CatalogToCSV writes the rows for you: variants
        grouped under one product, SKUs and barcodes copied as printed,
        wholesale price in Cost per item, and Price from the MSRP or your
        markup. Order terms and freight lines are skipped, and every product
        is set to Draft. On our 3-page{" "}
        <a href="/sample-wholesale-line-sheet.pdf" target="_blank" rel="noopener">
          sample line sheet
        </a>{" "}
        it found 13 products and 27 variants in about 10 seconds.
      </p>
      <p>
        You can preview up to 5 products for free to see how it handles your
        supplier&apos;s layout before paying $5.99 for the file.
      </p>

      <GuideNote>
        <p>
          <strong>Before you publish</strong>, whichever way you built the
          file:
        </p>
        <ul>
          <li>
            Add product photos. A product CSV carries text fields; images are
            added in Shopify.
          </li>
          <li>Set inventory quantities and locations.</li>
          <li>Rewrite supplier descriptions in your own words.</li>
          <li>Spot-check a few prices and SKUs against the PDF.</li>
        </ul>
      </GuideNote>
    </GuideLayout>
  );
}
