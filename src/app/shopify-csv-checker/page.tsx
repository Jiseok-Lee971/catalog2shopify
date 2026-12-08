import type { Metadata } from "next";
import Link from "next/link";
import CsvChecker from "@/components/CsvChecker";
import {
  CONTAINER,
  SECTION_LEAD,
  SECTION_TITLE,
  SiteFooter,
  SiteHeader,
} from "@/components/SiteChrome";
import { FaqSection, JsonLd, type FaqItem } from "@/components/TrustSections";
import { SITE_URL } from "@/lib/guides";

const PAGE_URL = `${SITE_URL}/shopify-csv-checker`;
const TITLE = "Free Shopify product CSV checker: find and fix import errors";
const DESCRIPTION =
  "Check a Shopify product CSV before you import it. Finds wrong headers, broken variants, prices with currency symbols, barcodes that lost their zeros and more, then fixes what it safely can. Free, and your file never leaves your browser.";

export const metadata: Metadata = {
  title: `${TITLE} | CatalogToCSV`,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: "website",
    url: PAGE_URL,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
  },
};

const CHECKS: { title: string; items: string[] }[] = [
  {
    title: "File and headers",
    items: [
      "UTF-8 encoding, comma separators and the 15 MB limit",
      "Header spelling and capitals, which Shopify matches exactly",
      "Old and new template headers for the same field, like Barcode and Barcodes",
      "SKU or weight columns without the Option1 columns Shopify requires with them",
      "Quotes that break the row structure",
    ],
  },
  {
    title: "Products and variants",
    items: [
      "URL handles with spaces, capitals or symbols",
      "Rows with no handle, and products whose rows are split up",
      "Option values with no option name, or variants missing a value",
      "Two variants with the same options",
      "Navy vs navy, extra spaces, and sizes Excel turned into dates",
    ],
  },
  {
    title: "Values",
    items: [
      "Prices with $, currency codes, thousands separators or decimal commas",
      "Blank prices that would import as 0.00",
      "Barcodes that lost leading zeros or turned into 7.4E+11, checked against the GS1 check digit",
      "Status, true/false, inventory policy and weight unit values",
      "Image paths that aren't public web addresses",
    ],
  },
];

const FAQS: FaqItem[] = [
  {
    q: "Is my file uploaded anywhere?",
    a: "No. The checker runs entirely in your browser. The file is read on your computer and is never sent to our server or anyone else.",
  },
  {
    q: "What does the fixed CSV change?",
    a: "Only problems with one right answer: header spelling, the column separator, encoding, handle format, currency symbols in prices, yes/no in true/false columns, weight units, spaces around option values, and barcode leading zeros where the check digit confirms the full code. Everything else is left exactly as it was, and the checker lists what still needs you.",
  },
  {
    q: "Does it work with an export from my Shopify store?",
    a: "Yes. It accepts both the current Shopify template (URL handle, Price, Barcodes) and the older one (Handle, Variant Price, Variant Barcode), including image-only rows.",
  },
  {
    q: "Can it check a WooCommerce CSV?",
    a: "Not yet. This checker follows Shopify's product CSV rules. CatalogToCSV can create a WooCommerce CSV from a supplier PDF.",
  },
  {
    q: "Does a clean result guarantee the import works?",
    a: "No checker can promise that, because some things depend on your store, such as an existing fulfillment service or products with the same handle. Import as draft first and look over a few products before publishing.",
  },
];

export default function ShopifyCsvCheckerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#16181A]">
      <SiteHeader showConvertLink />

      <main className="flex-1">
        <section className={`${CONTAINER} pb-14 pt-12 sm:pb-20 sm:pt-16`}>
          <div className="mx-auto max-w-[820px]">
            <p className="text-[14.5px] font-semibold text-[#17483A]">Free tool</p>
            <h1 className="font-display mt-2 text-[36px] font-normal leading-[1.1] tracking-[-0.015em] text-balance sm:text-[46px]">
              Shopify product CSV checker
            </h1>
            <p className="mt-4 max-w-[680px] text-[17px] leading-relaxed text-pretty text-[#3D4246]">
              Find the problems that make a product import fail or come out
              wrong, before you click Import. Get a fixed file for the ones with
              one right answer. Free, no account, and your file stays in your
              browser.
            </p>
            <div className="mt-8">
              <CsvChecker />
            </div>
          </div>
        </section>

        <section className="border-y border-[#E6E6E1] bg-white py-16 sm:py-20">
          <div className={CONTAINER}>
            <h2 className={`${SECTION_TITLE} max-w-[760px]`}>What it checks</h2>
            <p className={SECTION_LEAD}>
              The rules come from Shopify&apos;s help center on product CSV
              files, plus the spreadsheet mistakes we see most in supplier data.
            </p>
            <div className="mt-10 grid gap-x-9 gap-y-8 md:grid-cols-3">
              {CHECKS.map((group) => (
                <div key={group.title} className="border-t border-[#D9D9D3] pt-5">
                  <h3 className="text-[18px] font-semibold tracking-[-0.012em]">{group.title}</h3>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-[#5F6468]">
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-10 max-w-[720px] text-[15px] leading-relaxed text-[#5F6468]">
              Want the background? Read{" "}
              <Link
                href="/guides/shopify-csv-variants"
                className="font-medium text-[#17483A] underline decoration-[#17483A]/35 underline-offset-[3px]"
              >
                how variants work in a Shopify CSV
              </Link>{" "}
              and{" "}
              <Link
                href="/guides/shopify-csv-barcode-leading-zeros"
                className="font-medium text-[#17483A] underline decoration-[#17483A]/35 underline-offset-[3px]"
              >
                why barcodes lose their leading zeros
              </Link>
              .
            </p>
          </div>
        </section>

        <FaqSection faqs={FAQS} />
      </main>

      <SiteFooter />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Shopify product CSV checker",
          url: PAGE_URL,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Any",
          browserRequirements: "Requires JavaScript",
          description: DESCRIPTION,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />
    </div>
  );
}
