import Link from "next/link";
import CatalogConverter from "@/components/CatalogConverter";
import { isPolarConfigured } from "@/lib/polar";
import type { SeoLandingConfig } from "@/lib/seoLandingData";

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

export default function SeoLandingTemplate({
  config,
}: {
  config: SeoLandingConfig;
}) {
  return (
    <div className="min-h-screen bg-[#F7F3EA] text-[#191815]">
      <div className="mx-auto flex min-h-screen max-w-[1080px] flex-col px-6 sm:px-10">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-[#D7D0C1] py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="h-6 w-6" />
            <span className="font-editorial text-[22px] font-bold tracking-tight text-[#191815]">
              CatalogToCSV
            </span>
          </Link>

          <span className="font-editorial text-[15px] italic text-[#3F3C36]">
            No account needed · Up to 25 MB
          </span>
        </header>

        {/* Main Converter + Tailored Guidance */}
        <main className="flex-1 py-10 sm:py-14">
          <CatalogConverter
            isPaymentLive={isPolarConfigured()}
            defaultPlatform={config.defaultPlatform}
            heroTitle={config.heroTitle}
            heroSubtitle={config.heroSubtitle}
          />

          {/* Tailored Use-Case Breakdown */}
          <section className="mt-14 border-t border-[#D7D0C1] pt-12">
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#7E2B27]">
              {config.eyebrow}
            </p>
            <h2 className="font-editorial mt-1.5 text-[28px] font-bold text-[#191815]">
              {config.sectionHeading}
            </h2>

            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {config.highlights.map((item) => (
                <div
                  key={item.title}
                  className="rounded-lg border border-[#D8D1C4] bg-[#FFFDF9] p-5"
                >
                  <h3 className="font-editorial text-[18px] font-bold text-[#1A4735]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#4A463E]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Tailored FAQ */}
          <section className="mt-12 border-t border-[#D7D0C1] pt-10">
            <h2 className="font-editorial text-[24px] font-bold text-[#191815]">
              Frequently asked questions
            </h2>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {config.faqs.map((faq) => (
                <div
                  key={faq.q}
                  className="rounded-lg border border-[#DCD5C7] bg-[#FAF7F0] p-5"
                >
                  <h3 className="text-sm font-semibold text-[#191815]">
                    {faq.q}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5A554C]">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Footer with Cross-Links */}
        <footer className="border-t border-[#D7D0C1] py-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <Link href="/" className="flex items-center gap-2">
              <BrandMark className="h-5 w-5" />
              <span className="font-editorial text-[17px] font-bold text-[#191815]">
                CatalogToCSV
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 font-editorial text-[14px] text-[#3F3C36]">
              <Link
                href="/pdf-price-list-to-shopify"
                className="hover:text-[#1A4735]"
              >
                Price Lists
              </Link>
              <Link
                href="/lookbook-pdf-to-shopify"
                className="hover:text-[#1A4735]"
              >
                Lookbooks
              </Link>
              <Link
                href="/invoice-pdf-to-shopify-csv"
                className="hover:text-[#1A4735]"
              >
                Invoices
              </Link>
              <Link
                href="/pdf-to-woocommerce-csv"
                className="hover:text-[#1A4735]"
              >
                WooCommerce
              </Link>
              <span className="text-[#C7BFAF]">·</span>
              <Link href="/privacy" className="hover:text-[#1A4735]">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-[#1A4735]">
                Terms
              </Link>
              <Link href="/refund" className="hover:text-[#1A4735]">
                Refunds
              </Link>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
