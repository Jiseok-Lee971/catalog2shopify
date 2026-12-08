import type { Metadata } from "next";
import Link from "next/link";
import GuideLayout, { GuideNote, GuideTable, guideMetadata } from "@/components/GuideLayout";
import { getGuide } from "@/lib/guides";

const guide = getGuide("shopify-csv-barcode-leading-zeros");

export const metadata: Metadata = guideMetadata(guide);

export default function BarcodeLeadingZerosGuide() {
  return (
    <GuideLayout guide={guide}>
      <p>
        You build a product CSV, open it in Excel to fix a price, save it, and
        import it into Shopify. The products look fine, but the barcodes are
        wrong. A UPC printed as <code>007410091201</code> is now{" "}
        <code>7410091201</code>, and some longer codes have turned into
        something like <code>7.4101E+11</code>.
      </p>
      <p>
        Shopify didn&apos;t do this. The file was changed before it got there.
      </p>

      <h2>What Excel does to a barcode column</h2>
      <p>
        When Excel opens a CSV, it guesses the type of every cell. A cell that
        contains only digits is treated as a number, and numbers don&apos;t
        have leading zeros, so they are dropped. Long numbers are also shown in
        scientific notation in the default cell format. If you then save the
        file as CSV, Excel writes out what it is showing, not what was in the
        original file.
      </p>
      <GuideTable
        head={["In the supplier PDF", "After open and save in Excel"]}
        rows={[
          ["007410091201", "7410091201"],
          ["0081234500101", "81234500101"],
          ["004812 (SKU)", "4812"],
          ["1-2 (size option)", "2-Jan (read as a date)"],
        ]}
        mono={[0, 1]}
      />
      <p>
        The same thing happens to numeric SKUs, and to option values that look
        like dates or fractions. SKUs with letters in them, like{" "}
        <code>00340-WHT-S</code>, are left alone because Excel can&apos;t read
        them as numbers.
      </p>

      <h2>How to tell if your file is affected</h2>
      <p>
        Open the CSV in a plain text editor (Notepad on Windows, TextEdit on a
        Mac in plain text mode) instead of a spreadsheet. What you see there is
        exactly what Shopify will import. If the barcode column shows the full
        code with its zeros, the file is fine, even if Excel displays it
        differently.
      </p>
      <p>
        Or drop the file into our free{" "}
        <Link href="/shopify-csv-checker">Shopify CSV checker</Link>. It flags
        barcodes that lost their zeros or turned into scientific notation, and
        puts the zeros back where the check digit confirms the full code. The
        file stays in your browser.
      </p>

      <h2>Three ways to edit the CSV without losing zeros</h2>
      <h3>1. Don&apos;t round-trip the file through Excel</h3>
      <p>
        If you only need to look at the data, opening it in Excel is harmless.
        The damage happens when you save. Make small fixes in a text editor,
        or fix prices and titles after import in the Shopify admin.
      </p>

      <h3>2. Import into Excel with the columns set to Text</h3>
      <ol>
        <li>
          Open a blank workbook and go to <strong>Data</strong> then{" "}
          <strong>From Text/CSV</strong>.
        </li>
        <li>
          Pick the file and choose <strong>Transform Data</strong> instead of{" "}
          <strong>Load</strong>.
        </li>
        <li>
          Change the type of the Barcode and SKU columns (and any option
          columns with sizes like 1-2) to <strong>Text</strong>, then load the
          data.
        </li>
        <li>
          Save as <strong>CSV UTF-8</strong> when you&apos;re done.
        </li>
      </ol>

      <h3>3. Use Google Sheets with conversion turned off</h3>
      <p>
        In Google Sheets, use <strong>File</strong> then{" "}
        <strong>Import</strong> rather than opening the file directly, and
        untick the option to convert text to numbers, dates, and formulas.
        Then download it again as CSV.
      </p>

      <GuideNote>
        <p>
          <strong>Already imported bad barcodes?</strong> Fix the file using
          one of the methods above and import it again. In the Shopify import
          dialog you can choose to overwrite products that have the same URL
          handle, which updates the existing products instead of creating
          duplicates.
        </p>
      </GuideNote>

      <h2>How CatalogToCSV handles barcodes</h2>
      <p>
        CatalogToCSV copies SKUs and barcodes from the PDF as text, exactly as
        they are printed, zeros included. The CSV it gives you already has the
        right values, so you can import it into Shopify as is. If you want to
        edit it first, you can change titles, SKUs, options and prices in the
        built-in editor before downloading, which avoids the spreadsheet step
        entirely.
      </p>
      <p>
        For the rest of the file format, see{" "}
        <Link href="/guides/shopify-csv-variants">
          how Shopify reads variants in a CSV
        </Link>
        .
      </p>
    </GuideLayout>
  );
}
