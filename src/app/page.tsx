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

          {/* Zero-cost Static Real Conversion Example Showcase */}
          <section className="mt-14 border-t border-[#D7D0C1] pt-12">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#7E2B27]">
                  Complex Unstructured PDF → Clean 17-Column Shopify CSV
                </p>
                <h2 className="font-editorial mt-1 text-[28px] font-bold leading-tight text-[#191815]">
                  Even messy narrative line sheets &amp; 20-page catalogs
                </h2>
              </div>
              <span className="inline-flex w-fit items-center rounded border border-[#D7D0C1] bg-[#FFFDF9] px-2.5 py-1 font-mono text-[11px] text-[#1A4735]">
                20 pages · 80 products · 180 variants → ~28s
              </span>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-12">
              {/* Left: Messy Unstructured Supplier PDF Excerpt */}
              <div className="flex flex-col justify-between rounded-lg border border-[#D8D1C4] bg-[#F1E9D8] p-5 shadow-[0_6px_20px_-14px_rgba(25,24,21,0.2)] lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between border-b border-[#C9BFA9] pb-2">
                    <span className="font-editorial text-[13px] italic text-[#3F3A32]">
                      Input · Unstructured supplier brochure PDF
                    </span>
                    <span className="font-mono text-[10px] text-[#7D776C]">
                      20 PAGES · MIXED LAYOUT
                    </span>
                  </div>

                  {/* Distractor Noise */}
                  <div className="mt-3 rounded border border-dashed border-[#C7BBA4] bg-[#EAE0CC]/70 px-2.5 py-1.5 font-mono text-[10px] leading-relaxed text-[#7A7264] line-through decoration-[#B8532A]/40">
                    Opening order min $300.00 · Free shipping over $1,000 · Net
                    30 · Visit Booth #412 at NY NOW!
                  </div>

                  {/* Narrative Prose Block 1: Scattered 2x2 Options */}
                  <div className="mt-3 rounded bg-[#FAF6EC]/90 p-3 text-[11.5px] leading-relaxed text-[#33302A]">
                    <p className="font-sans text-[11.5px] font-bold uppercase tracking-wide text-[#7E2B27]">
                      Artisan Coffee Collection
                    </p>
                    <p className="mt-1 font-editorial text-[12.5px]">
                      “Our{" "}
                      <strong className="font-semibold text-[#191815]">
                        Kyoto Ceramic Pour-Over Dripper
                      </strong>{" "}
                      comes in two finishes and two sizes. In{" "}
                      <span className="underline decoration-[#1A4735]/40">
                        Matte White
                      </span>
                      , the 1–2 Cup (code{" "}
                      <span className="font-mono text-[11px]">00340-WHT-S</span>
                      ) is $16.50, while 3–4 Cup (
                      <span className="font-mono text-[11px]">00340-WHT-L</span>
                      ) is $19.50. In{" "}
                      <span className="underline decoration-[#1A4735]/40">
                        Raw Terracotta
                      </span>
                      , 1–2 Cup (
                      <span className="font-mono text-[11px]">00340-TER-S</span>
                      ) is $16.50 and 3–4 Cup (
                      <span className="font-mono text-[11px]">00340-TER-L</span>
                      ) is $19.50. No barcode or MSRP.”
                    </p>
                  </div>

                  {/* Narrative Prose Block 2: Tiered Pricing + Imperial Weight + Leading-Zero UPC */}
                  <div className="mt-2.5 rounded bg-[#FAF6EC]/90 p-3 text-[11.5px] leading-relaxed text-[#33302A]">
                    <p className="font-sans text-[11.5px] font-bold uppercase tracking-wide text-[#7E2B27]">
                      Winter Knitwear
                    </p>
                    <p className="mt-1 font-editorial text-[12.5px]">
                      “
                      <strong className="font-semibold text-[#191815]">
                        Alpine Merino Beanie
                      </strong>{" "}
                      in Forest Green (
                      <span className="font-mono text-[11px]">00912-GRN</span>,
                      UPC{" "}
                      <span className="font-mono text-[11px]">
                        007410091201
                      </span>
                      ) &amp; Navy (
                      <span className="font-mono text-[11px]">00912-NVY</span>,
                      UPC{" "}
                      <span className="font-mono text-[11px]">
                        007410091202
                      </span>
                      ).{" "}
                      <span className="font-semibold">
                        $14.25 for 6–23 pcs
                      </span>
                      , dropping to $12.00 for 24+. MSRP $34.00. Weighs{" "}
                      <span className="font-semibold">3.5 oz</span>.”
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-1.5 border-t border-dashed border-[#C9BFA9] pt-3 font-mono text-[10.5px] text-[#4A463E]">
                  <span>✓ Noise &amp; promos ignored</span>
                  <span>✓ 2×2 prose matrix grouped</span>
                  <span>✓ 3.5 oz → 99.22 g converted</span>
                  <span>✓ MOQ tier ($14.25) picked</span>
                </div>
              </div>

              {/* Right: Official Shopify CSV Spreadsheet Output */}
              <div className="flex flex-col justify-between overflow-hidden rounded-lg border border-[#D8D1C4] bg-[#FFFDF9] shadow-[0_8px_24px_-16px_rgba(25,24,21,0.18)] lg:col-span-7">
                <div>
                  <div className="flex items-center justify-between border-b border-[#E2DBD0] bg-[#FAF7F0] px-4 py-2.5">
                    <span className="font-mono text-[11px] font-semibold text-[#1A4735]">
                      alder-pine-2026-shopify.csv
                    </span>
                    <span className="font-mono text-[10.5px] text-[#6B665C]">
                      UTF-8 BOM · 2.0x markup · 0 import errors
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left font-mono text-[10.5px] tabular-nums">
                      <thead>
                        <tr className="border-b border-[#DCD5C7] bg-[#EFECE3] text-[#3F3C36]">
                          <th className="whitespace-nowrap px-2.5 py-2 font-semibold">
                            Title
                          </th>
                          <th className="whitespace-nowrap px-2.5 py-2 font-semibold">
                            URL handle
                          </th>
                          <th className="whitespace-nowrap px-2.5 py-2 font-semibold">
                            Option1 / Option2
                          </th>
                          <th className="whitespace-nowrap px-2.5 py-2 font-semibold">
                            SKU / Barcode
                          </th>
                          <th className="whitespace-nowrap px-2.5 py-2 text-right font-semibold">
                            Price
                          </th>
                          <th className="whitespace-nowrap px-2.5 py-2 text-right font-semibold">
                            Cost
                          </th>
                          <th className="whitespace-nowrap px-2.5 py-2 text-right font-semibold">
                            Weight(g)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE7DC] text-[#191815]">
                        <tr className="bg-[#FFFDF9]">
                          <td className="whitespace-nowrap px-2.5 py-2 font-sans font-semibold">
                            Kyoto Ceramic Dripper
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-[#1A4735]">
                            kyoto-ceramic-dripper
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            Finish: Matte White · Size: 1-2 Cup
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            00340-WHT-S
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-semibold">
                            33.00
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#6B665C]">
                            16.50
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#B0A99B]">
                            —
                          </td>
                        </tr>
                        <tr className="bg-[#FAF8F2]">
                          <td className="whitespace-nowrap px-2.5 py-2 italic text-[#B0A99B]">
                            (blank)
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-[#1A4735]">
                            kyoto-ceramic-dripper
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            Matte White · 3-4 Cup
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            00340-WHT-L
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-semibold">
                            39.00
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#6B665C]">
                            19.50
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#B0A99B]">
                            —
                          </td>
                        </tr>
                        <tr className="bg-[#FAF8F2]">
                          <td className="whitespace-nowrap px-2.5 py-2 italic text-[#B0A99B]">
                            (blank)
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-[#1A4735]">
                            kyoto-ceramic-dripper
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            Raw Terracotta · 1-2 Cup
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            00340-TER-S
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-semibold">
                            33.00
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#6B665C]">
                            16.50
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#B0A99B]">
                            —
                          </td>
                        </tr>
                        <tr className="bg-[#FAF8F2]">
                          <td className="whitespace-nowrap px-2.5 py-2 italic text-[#B0A99B]">
                            (blank)
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-[#1A4735]">
                            kyoto-ceramic-dripper
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            Raw Terracotta · 3-4 Cup
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            00340-TER-L
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-semibold">
                            39.00
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#6B665C]">
                            19.50
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#B0A99B]">
                            —
                          </td>
                        </tr>
                        <tr className="border-t border-[#D7D0C1] bg-[#FFFDF9]">
                          <td className="whitespace-nowrap px-2.5 py-2 font-sans font-semibold">
                            Alpine Merino Beanie
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-[#1A4735]">
                            alpine-merino-beanie
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            Color: Forest Green
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            00912-GRN
                            <span className="block text-[9.5px] text-[#7D776C]">
                              007410091201
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-semibold text-[#7E2B27]">
                            34.00
                            <span className="block text-[9px] font-normal">
                              MSRP
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#6B665C]">
                            14.25
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#1A4735]">
                            99.22
                          </td>
                        </tr>
                        <tr className="bg-[#FAF8F2]">
                          <td className="whitespace-nowrap px-2.5 py-2 italic text-[#B0A99B]">
                            (blank)
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-[#1A4735]">
                            alpine-merino-beanie
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            Navy
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2">
                            00912-NVY
                            <span className="block text-[9.5px] text-[#7D776C]">
                              007410091202
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right font-semibold text-[#7E2B27]">
                            34.00
                            <span className="block text-[9px] font-normal">
                              MSRP
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#6B665C]">
                            14.25
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2 text-right text-[#1A4735]">
                            99.22
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2DBD0] bg-[#FAF7F0] px-4 py-2.5 text-[11px] text-[#5A554C]">
                  <span className="font-mono text-[#1A4735]">
                    … + 174 more variant rows cleanly formatted across 20 pages
                  </span>
                  <span className="font-editorial italic text-[#6B665C]">
                    Imports safely as Draft
                  </span>
                </div>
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
