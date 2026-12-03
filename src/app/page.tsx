import Link from "next/link";
import CatalogConverter from "@/components/CatalogConverter";
import {
  FaqSection,
  HOME_FAQS,
  JsonLd,
  TrustStrip,
  WhyNotGenericAi,
} from "@/components/TrustSections";
import { isPolarConfigured } from "@/lib/polar";

export const dynamic = "force-dynamic";

// Copied from an actual full extraction of public/sample-wholesale-line-sheet.pdf
// (13 products, 27 variants). Prices use the default rules: 2x cost, or MSRP when listed.
const SHOWCASE_ROWS = [
  { title: "Kyoto Ceramic Pour-Over Dripper", options: "Matte White, 1-2 Cup", sku: "00340-WHT-S", barcode: "", cost: "16.50", price: "33.00", grams: "" },
  { title: "", options: "Matte White, 3-4 Cup", sku: "00340-WHT-L", barcode: "", cost: "19.50", price: "39.00", grams: "" },
  { title: "", options: "Raw Terracotta, 1-2 Cup", sku: "00340-TER-S", barcode: "", cost: "16.50", price: "33.00", grams: "" },
  { title: "", options: "Raw Terracotta, 3-4 Cup", sku: "00340-TER-L", barcode: "", cost: "19.50", price: "39.00", grams: "" },
  { title: "Alpine Merino Beanie", options: "Forest Green", sku: "00912-GRN", barcode: "007410091201", cost: "14.25", price: "34.00", grams: "99.22" },
  { title: "", options: "Navy", sku: "00912-NVY", barcode: "007410091202", cost: "14.25", price: "34.00", grams: "99.22" },
];

function BrandMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.5 3.5H16.5L21.5 8.5V23C21.5 23.8284 20.8284 24.5 20 24.5H6.5C5.67157 24.5 5 23.8284 5 23V5C5 4.17157 5.67157 3.5 6.5 3.5Z"
        stroke="#1A4735"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="#FFFDF9"
      />
      <path
        d="M16 3.5V9H21.5"
        stroke="#1A4735"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line
        x1="8.5"
        y1="13"
        x2="18"
        y2="13"
        stroke="#1A4735"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="8.5"
        y1="16.8"
        x2="18"
        y2="16.8"
        stroke="#1A4735"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="8.5"
        y1="20.6"
        x2="14.5"
        y2="20.6"
        stroke="#1A4735"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F7F3EA] text-[#191815]">
      <div className="mx-auto flex min-h-screen max-w-[1080px] flex-col px-6 sm:px-10">
        {/* Minimalist Editorial Header */}
        <header className="flex items-center justify-between border-b border-[#D7D0C1] py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="h-6 w-6" />
            <span className="font-editorial text-[22px] font-bold tracking-tight text-[#191815]">
              CatalogToCSV
            </span>
          </Link>

          <span className="font-editorial text-[15px] italic text-[#3F3C36]">
            No account needed
          </span>
        </header>

        {/* Main Hero + Interactive Converter */}
        <main className="flex-1 py-10 sm:py-14">
          <CatalogConverter isPaymentLive={isPolarConfigured()} />

          {/* Real output from the sample line sheet (measured, not mocked) */}
          <section className="mt-14 border-t border-[#D7D0C1] pt-12">
            <h2 className="font-editorial text-[28px] font-bold leading-tight text-[#191815]">
              A real run on our sample line sheet
            </h2>
            <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-[#3F3C36]">
              We put the 3-page sample through CatalogToCSV. It found 13
              products and 27 variants in about 10 seconds. Below is part of
              page 1 and the rows it produced.{" "}
              <a
                href="/sample-wholesale-line-sheet.pdf"
                target="_blank"
                rel="noopener"
                className="font-medium text-[#1A4735] underline decoration-[#1A4735]/40 underline-offset-2 hover:decoration-[#1A4735]"
              >
                Open the sample PDF
              </a>
            </p>

            <div className="mt-6 flex flex-col gap-5">
              {/* Top: excerpt of the sample PDF */}
              <div className="rounded-lg border border-[#D8D1C4] bg-[#F1E9D8] p-5 shadow-[0_6px_20px_-14px_rgba(25,24,21,0.2)]">
                <div>
                  <p className="border-b border-[#C9BFA9] pb-2 font-editorial text-[14px] italic text-[#3F3A32]">
                    From page 1 of the sample PDF
                  </p>

                  <p className="mt-3 rounded border border-dashed border-[#C7BBA4] bg-[#EAE0CC]/70 px-3 py-2 text-[13px] leading-relaxed text-[#7A7264] line-through decoration-[#B8532A]/40">
                    Opening order minimum $300.00. Free freight on orders over
                    $1,000. Net 30 for approved accounts. Visit us at Booth #412!
                  </p>

                  <div className="mt-3 grid gap-2.5 md:grid-cols-2">
                  <div className="rounded bg-[#FAF6EC]/90 p-3.5">
                    <p className="text-[13px] font-bold uppercase tracking-wide text-[#7E2B27]">
                      Artisan Coffee Collection
                    </p>
                    <p className="mt-1 font-editorial text-[15px] leading-relaxed text-[#33302A]">
                      Our{" "}
                      <strong className="font-semibold text-[#191815]">
                        Kyoto Ceramic Pour-Over Dripper
                      </strong>{" "}
                      comes in two finishes and two sizes. In Matte White, the
                      1-2 Cup (code <span className="font-mono">00340-WHT-S</span>)
                      is $16.50, while the 3-4 Cup (
                      <span className="font-mono">00340-WHT-L</span>) is
                      $19.50. In Raw Terracotta, the 1-2 Cup (
                      <span className="font-mono">00340-TER-S</span>) is $16.50
                      and the 3-4 Cup (
                      <span className="font-mono">00340-TER-L</span>) is $19.50.
                    </p>
                  </div>

                  <div className="rounded bg-[#FAF6EC]/90 p-3.5">
                    <p className="text-[13px] font-bold uppercase tracking-wide text-[#7E2B27]">
                      Winter Knitwear
                    </p>
                    <p className="mt-1 font-editorial text-[15px] leading-relaxed text-[#33302A]">
                      The{" "}
                      <strong className="font-semibold text-[#191815]">
                        Alpine Merino Beanie
                      </strong>{" "}
                      comes in Forest Green (
                      <span className="font-mono">00912-GRN</span>, UPC{" "}
                      <span className="font-mono">007410091201</span>) and Navy
                      (<span className="font-mono">00912-NVY</span>, UPC{" "}
                      <span className="font-mono">007410091202</span>). $14.25
                      per piece for 6-23 pcs, dropping to $12.00 for 24+. MSRP
                      $34.00. Weighs 3.5 oz.
                    </p>
                  </div>
                  </div>
                </div>

                <p className="mt-4 border-t border-dashed border-[#C9BFA9] pt-3 text-[13px] leading-relaxed text-[#4A463E]">
                  It skipped the order terms, grouped the dripper&apos;s
                  finishes and sizes into one product, used the 6-23 piece
                  price as cost, kept the leading zeros in the UPCs, and turned
                  3.5 oz into 99.22 g.
                </p>
              </div>

              {/* Bottom: the rows CatalogToCSV produced */}
              <div className="overflow-hidden rounded-lg border border-[#D8D1C4] bg-[#FFFDF9] shadow-[0_8px_24px_-16px_rgba(25,24,21,0.18)]">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DBD0] bg-[#FAF7F0] px-4 py-2.5">
                    <span className="font-mono text-[13px] font-semibold text-[#1A4735]">
                      sample-wholesale-line-sheet-shopify.csv
                    </span>
                    <span className="text-[13px] text-[#6B665C]">
                      Default rules: 2x markup, MSRP when listed
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-[13px] tabular-nums">
                      <thead>
                        <tr className="border-b border-[#DCD5C7] bg-[#EFECE3] text-[#3F3C36]">
                          <th className="whitespace-nowrap px-3 py-2 font-semibold">
                            Title
                          </th>
                          <th className="whitespace-nowrap px-3 py-2 font-semibold">
                            Options
                          </th>
                          <th className="whitespace-nowrap px-3 py-2 font-semibold">
                            SKU
                          </th>
                          <th className="whitespace-nowrap px-3 py-2 text-right font-semibold">
                            Cost
                          </th>
                          <th className="whitespace-nowrap px-3 py-2 text-right font-semibold">
                            Price
                          </th>
                          <th className="whitespace-nowrap px-3 py-2 text-right font-semibold">
                            Grams
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE7DC] text-[#191815]">
                        {SHOWCASE_ROWS.map((row) => (
                          <tr
                            key={row.sku}
                            className={
                              row.title
                                ? "border-t border-[#D7D0C1] bg-[#FFFDF9]"
                                : "bg-[#FAF8F2]"
                            }
                          >
                            <td className="whitespace-nowrap px-3 py-2 font-semibold">
                              {row.title}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2">
                              {row.options}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 font-mono">
                              {row.sku}
                              {row.barcode && (
                                <span className="block text-[12px] text-[#6B665C]">
                                  {row.barcode}
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right text-[#6B665C]">
                              {row.cost}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right font-semibold">
                              {row.price}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right text-[#6B665C]">
                              {row.grams}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <p className="border-t border-[#E2DBD0] bg-[#FAF7F0] px-4 py-2.5 text-[13px] text-[#5A554C]">
                  Plus 21 more rows for the other 11 products. Every row
                  imports as Draft.
                </p>
              </div>
            </div>
          </section>

          <WhyNotGenericAi />
          <TrustStrip />
          <FaqSection faqs={HOME_FAQS} />
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "CatalogToCSV",
              url: "https://www.catalogtocsv.com",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              description:
                "Converts wholesale supplier PDF catalogs and price lists into Shopify and WooCommerce product import CSVs.",
              offers: {
                "@type": "Offer",
                price: "5.99",
                priceCurrency: "USD",
              },
            }}
          />
        </main>

        {/* Horizontal "How it works" Strip */}
        <section className="border-t border-b border-[#D7D0C1] py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center sm:gap-0">
            <div className="sm:col-span-3 sm:pr-5">
              <h2 className="font-editorial text-[22px] font-bold text-[#1A4735]">
                How it works
              </h2>
            </div>

            <div className="font-editorial text-[16px] text-[#2A2824] sm:col-span-3 sm:border-l sm:border-[#D7D0C1] sm:px-5">
              Upload your supplier PDF
            </div>

            <div className="font-editorial text-[16px] text-[#2A2824] sm:col-span-3 sm:border-l sm:border-[#D7D0C1] sm:px-5">
              Review products and prices
            </div>

            <div className="font-editorial text-[16px] text-[#2A2824] sm:col-span-3 sm:border-l sm:border-[#D7D0C1] sm:pl-5">
              Download and import to Shopify
            </div>
          </div>
        </section>

        {/* Minimalist Editorial Footer */}
        <footer className="flex flex-col items-center justify-between gap-4 py-6 sm:flex-row">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark className="h-5 w-5" />
            <span className="font-editorial text-[17px] font-bold text-[#191815]">
              CatalogToCSV
            </span>
          </Link>

          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-editorial text-[14px] text-[#3F3C36]">
            <Link
              href="/pdf-price-list-to-shopify"
              className="transition hover:text-[#1A4735]"
            >
              Price Lists
            </Link>
            <Link
              href="/lookbook-pdf-to-shopify"
              className="transition hover:text-[#1A4735]"
            >
              Lookbooks
            </Link>
            <Link
              href="/invoice-pdf-to-shopify-csv"
              className="transition hover:text-[#1A4735]"
            >
              Invoices
            </Link>
            <Link
              href="/pdf-to-woocommerce-csv"
              className="transition hover:text-[#1A4735]"
            >
              WooCommerce
            </Link>
            <span className="hidden text-[#C7BFAF] sm:inline">·</span>
            <Link href="/privacy" className="transition hover:text-[#1A4735]">
              Privacy
            </Link>
            <Link href="/terms" className="transition hover:text-[#1A4735]">
              Terms
            </Link>
            <Link href="/refund" className="transition hover:text-[#1A4735]">
              Refunds
            </Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
