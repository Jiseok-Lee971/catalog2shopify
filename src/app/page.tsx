import Link from "next/link";
import CatalogConverter from "@/components/CatalogConverter";
import { CONTACT_EMAIL } from "@/components/LegalLayout";
import { isLemonSqueezyConfigured } from "@/lib/lemonsqueezy";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Understated Editorial Masthead */}
      <header className="border-b border-[#DFD8CA] bg-[#F5F2EB]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-baseline gap-3">
            <span className="font-editorial text-xl font-bold tracking-tight text-[#1A1917]">
              CatalogToCSV
            </span>
            <span className="hidden font-mono text-[11px] text-[#7D776C] sm:inline">
              Wholesale PDF → Shopify CSV Workbench
            </span>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs text-[#4A463E]">
            <span className="hidden sm:inline">No login required</span>
            <span className="rounded border border-[#D8D1C4] bg-[#FFFDF9] px-2.5 py-1 text-[#1E4D3B]">
              $5.99 / file · No subscription
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        {/* Asymmetric Editorial Hero */}
        <section className="mb-10 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-widest text-[#B8532A]">
              For Independent Shopify Merchants
            </p>
            <h1 className="font-editorial mt-3 text-3xl font-bold leading-[1.14] tracking-tight text-[#1A1917] sm:text-4xl lg:text-[46px]">
              Still typing wholesale PDFs into Excel by hand?
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#4A463E]">
              Every season, suppliers send messy PDF line sheets and price
              lists. Drop any catalog here—we group variants, apply your retail
              markup, and build an{" "}
              <strong className="font-semibold text-[#1A1917]">
                official Shopify-ready CSV
              </strong>{" "}
              in seconds.
            </p>
          </div>

          {/* Concrete Before -> After Paper Snippet */}
          <div className="lg:col-span-5">
            <div className="rounded-lg border border-[#D8D1C4] bg-[#FAF7F0] p-4 font-mono text-[11px] leading-relaxed text-[#4A463E]">
              <div className="flex items-center justify-between border-b border-dashed border-[#DCD5C7] pb-2 text-[10px] uppercase tracking-wider text-[#7D776C]">
                <span>Before · Supplier PDF</span>
                <span>→ After · Shopify CSV</span>
              </div>
              <p className="mt-2.5 text-[#6B665C]">
                “Merino Beanie — Forest Green (00912-GRN), Navy (00912-NVY).
                6-23pcs $14.25, 24+ $12.00. MSRP $34.”
              </p>
              <div className="mt-3 rounded border border-[#E2DBD0] bg-[#FFFDF9] p-2.5 text-[10.5px] text-[#1A1917]">
                <div className="flex justify-between text-[#1E4D3B]">
                  <span>merino-beanie · Color: Forest Green</span>
                  <span>$34.00 (draft)</span>
                </div>
                <div className="mt-1 flex justify-between text-[#6B665C]">
                  <span>↳ merino-beanie · Color: Navy</span>
                  <span>Cost $14.25</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Converter Workbench */}
        <CatalogConverter isPaymentLive={isLemonSqueezyConfigured()} />

        {/* Maker's Note & Practical Checklist */}
        <section className="mt-16 border-t border-[#DFD8CA] pt-12">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#7D776C]">
                Maker&apos;s Note
              </p>
              <h2 className="font-editorial mt-2 text-2xl font-bold leading-snug text-[#1A1917]">
                You shouldn&apos;t need a monthly subscription just to clean up
                a CSV.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4A463E]">
                Most store owners only onboard new supplier catalogs a few times
                a season. Paying $39/month for a bloated Shopify app—or spending
                your evening copy-pasting SKUs—never made sense. So we built a
                simple, pay-per-file workbench instead.
              </p>
            </div>

            <div className="md:col-span-7">
              <div className="divide-y divide-[#E2DBD0] rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] px-5">
                <div className="py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-sm font-semibold text-[#1A1917]">
                      Two-stage extraction that never breaks variant rows
                    </h3>
                    <span className="font-mono text-[11px] text-[#1E4D3B]">
                      Variants Grouping
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
                    Asking an AI to write raw CSV breaks commas and variant
                    handles. Instead, we extract strict structured JSON first,
                    then compile Shopify&apos;s 17 official CSV columns
                    deterministically in code.
                  </p>
                </div>

                <div className="py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-sm font-semibold text-[#1A1917]">
                      Leading zeros preserved · Zero hallucinated fields
                    </h3>
                    <span className="font-mono text-[11px] text-[#1E4D3B]">
                      Data Integrity
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
                    SKUs and UPC barcodes starting with{" "}
                    <span className="font-mono">00</span> stay intact as exact
                    strings. If a supplier omits weight, barcode, or MSRP, we
                    leave it blank instead of guessing.
                  </p>
                </div>

                <div className="py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-sm font-semibold text-[#1A1917]">
                      Imports safely as Draft · UTF-8 BOM encoded
                    </h3>
                    <span className="font-mono text-[11px] text-[#1E4D3B]">
                      Safe Import
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
                    Every file includes UTF-8 BOM encoding for clean opening in
                    Excel and Shopify Admin, with product status defaulted to{" "}
                    <span className="font-mono">draft</span> so you can review
                    before going live.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-14 border-t border-[#DFD8CA]">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-[#7D776C] sm:flex-row sm:px-8">
          <div className="flex items-center gap-3">
            <p className="font-editorial text-sm text-[#4A463E]">
              CatalogToCSV
            </p>
            <span className="hidden font-mono text-[11px] sm:inline">
              · Shopify Official CSV Spec · UTF-8 BOM
            </span>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/terms" className="hover:text-[#1A1917]">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-[#1A1917]">
              Privacy
            </Link>
            <Link href="/refund" className="hover:text-[#1A1917]">
              Refund Policy
            </Link>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-mono hover:text-[#1A1917]"
            >
              {CONTACT_EMAIL}
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
