import Link from "next/link";
import CatalogConverter from "@/components/CatalogConverter";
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
                  Real Output Example · 0-Error Shopify Import
                </p>
                <h2 className="font-editorial mt-1 text-[28px] font-bold leading-tight text-[#191815]">
                  What your downloaded CSV actually looks like
                </h2>
              </div>
              <p className="font-editorial text-[14px] italic text-[#5A554C]">
                UTF-8 BOM · 17 official Shopify columns · Leading zeros kept
              </p>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-12">
              {/* Left: Supplier PDF Snippet */}
              <div className="rounded-lg border border-[#D8D1C4] bg-[#F1E9D8] p-5 shadow-[0_6px_20px_-14px_rgba(25,24,21,0.2)] lg:col-span-4">
                <div className="flex items-center justify-between border-b border-[#C9BFA9] pb-2">
                  <span className="font-editorial text-[13px] italic text-[#3F3A32]">
                    Input · Messy supplier PDF
                  </span>
                  <span className="font-mono text-[10px] text-[#7D776C]">
                    PAGE 1 OF 20
                  </span>
                </div>

                <div className="mt-3.5 space-y-3 font-mono text-[11px] leading-relaxed text-[#33302A]">
                  <div className="rounded bg-[#FAF6EC]/80 p-2.5">
                    <p className="font-sans text-[12px] font-bold text-[#7E2B27]">
                      1. Organic Cotton Tote Bag
                    </p>
                    <p className="mt-1 text-[#4A463E]">
                      • 00101-NAT-M | Natural / M | $8.50 (1-23), $7.20 (24+) |
                      UPC 0081234500101
                    </p>
                    <p className="mt-1 text-[#4A463E]">
                      • 00101-BLK-L | Black / L | $10.00 | MSRP $24.99 | UPC
                      0081234500103
                    </p>
                  </div>

                  <div className="rounded bg-[#FAF6EC]/80 p-2.5">
                    <p className="font-sans text-[12px] font-bold text-[#7E2B27]">
                      2. Brushed Brass Table Lamp
                    </p>
                    <p className="mt-1 text-[#4A463E]">
                      Single item, no options. Code 00450, wholesale $42.00
                      (1-5 pcs) or $38.00 (6+). 1.4 kg.
                    </p>
                  </div>
                </div>

                <ul className="mt-4 space-y-1.5 border-t border-dashed border-[#C9BFA9] pt-3 text-[11.5px] text-[#4A463E]">
                  <li>• Tiered pricing → picks MOQ tier ($8.50, $42.00)</li>
                  <li>• MSRP present → uses $24.99 instead of 2x markup</li>
                  <li>• No variants → auto-sets Default Title</li>
                </ul>
              </div>

              {/* Right: Official Shopify CSV Spreadsheet Preview */}
              <div className="overflow-hidden rounded-lg border border-[#D8D1C4] bg-[#FFFDF9] shadow-[0_8px_24px_-16px_rgba(25,24,21,0.18)] lg:col-span-8">
                <div className="flex items-center justify-between border-b border-[#E2DBD0] bg-[#FAF7F0] px-4 py-2.5">
                  <span className="font-mono text-[11px] font-semibold text-[#1A4735]">
                    nordic-catalog-shopify.csv
                  </span>
                  <span className="font-mono text-[10.5px] text-[#6B665C]">
                    Ready for Shopify Admin → Products → Import
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left font-mono text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b border-[#DCD5C7] bg-[#EFECE3] text-[#3F3C36]">
                        <th className="whitespace-nowrap px-3 py-2 font-semibold">
                          Title
                        </th>
                        <th className="whitespace-nowrap px-3 py-2 font-semibold">
                          URL handle
                        </th>
                        <th className="whitespace-nowrap px-3 py-2 font-semibold">
                          Option1
                        </th>
                        <th className="whitespace-nowrap px-3 py-2 font-semibold">
                          Option2
                        </th>
                        <th className="whitespace-nowrap px-3 py-2 font-semibold">
                          SKU
                        </th>
                        <th className="whitespace-nowrap px-3 py-2 text-right font-semibold">
                          Price
                        </th>
                        <th className="whitespace-nowrap px-3 py-2 text-right font-semibold">
                          Cost
                        </th>
                        <th className="whitespace-nowrap px-3 py-2 font-semibold">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE7DC] text-[#191815]">
                      <tr className="bg-[#FFFDF9]">
                        <td className="whitespace-nowrap px-3 py-2.5 font-sans font-semibold">
                          Organic Cotton Tote Bag
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[#1A4735]">
                          organic-cotton-tote-bag
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          Color: Natural
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          Size: M
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          00101-NAT-M
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">
                          17.00
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-[#6B665C]">
                          8.50
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[#6B665C]">
                          draft
                        </td>
                      </tr>
                      <tr className="bg-[#FAF8F2]">
                        <td className="whitespace-nowrap px-3 py-2.5 italic text-[#B0A99B]">
                          (blank)
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[#1A4735]">
                          organic-cotton-tote-bag
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          Black
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">L</td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          00101-BLK-L
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-[#7E2B27]">
                          24.99
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-[#6B665C]">
                          10.00
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 italic text-[#B0A99B]">
                          (blank)
                        </td>
                      </tr>
                      <tr className="bg-[#FFFDF9]">
                        <td className="whitespace-nowrap px-3 py-2.5 font-sans font-semibold">
                          Brushed Brass Table Lamp
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[#1A4735]">
                          brushed-brass-table-lamp
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          Title: Default Title
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[#B0A99B]">
                          —
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">00450</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">
                          84.00
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-[#6B665C]">
                          42.00
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-[#6B665C]">
                          draft
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2DBD0] bg-[#FAF7F0]/70 px-4 py-2.5 text-[11.5px] text-[#5A554C]">
                  <span>
                    + Also includes{" "}
                    <span className="font-mono text-[#191815]">
                      Description (HTML), Vendor, Type, Tags, Barcode, Weight
                      (grams)
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-[#1A4735]">
                    2.0x markup example
                  </span>
                </div>
              </div>
            </div>
          </section>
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
        <footer className="flex flex-col items-center justify-between gap-3 py-6 sm:flex-row">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark className="h-5 w-5" />
            <span className="font-editorial text-[17px] font-bold text-[#191815]">
              CatalogToCSV
            </span>
          </Link>

          <nav className="flex items-center gap-6 font-editorial text-[14px] text-[#3F3C36]">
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
