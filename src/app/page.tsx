import type { Metadata } from "next";
import CatalogConverter from "@/components/CatalogConverter";
import ScrollReveal from "@/components/ScrollReveal";
import SampleProducts from "@/components/SampleProducts";
import {
  CONTAINER,
  SECTION_LEAD,
  SECTION_TITLE,
  SiteFooter,
  SiteHeader,
} from "@/components/SiteChrome";
import {
  CheckBadge,
  ClosingCta,
  FaqSection,
  HOME_FAQS,
  HowItWorks,
  JsonLd,
  PricingSection,
  WhyNotGenericAi,
} from "@/components/TrustSections";
import { SITE_URL } from "@/lib/guides";
import { isPolarConfigured } from "@/lib/polar";

// Declared here rather than in the root layout, so other pages don't inherit it.
export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
};

export const dynamic = "force-dynamic";

const NAV_LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#sample", label: "Sample run" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

// Measured on a full extraction of public/sample-wholesale-line-sheet.pdf.
const SAMPLE_STATS = [
  { label: "Pages in the PDF", value: "3" },
  { label: "Products found", value: "13" },
  { label: "Variants grouped", value: "27" },
  { label: "Time to extract", value: "~10 s" },
];

const SAMPLE_HANDLED = [
  "Skipped the order terms, freight and booth notes",
  "Grouped the dripper's finishes and sizes into one product",
  "Used the 6-23 piece price as cost, not the bulk tier",
  "Kept the leading zeros in UPCs like 007410091201",
  "Turned 3.5 oz into 99.22 g for Shopify's weight column",
  "Set every product to Draft, so nothing goes live by accident",
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#16181A]">
      <SiteHeader links={NAV_LINKS} />
      <ScrollReveal />

      <main>
        <div className={`${CONTAINER} pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pb-[104px] lg:pt-[88px]`}>
          <CatalogConverter isPaymentLive={isPolarConfigured()} />
        </div>

        {/* Real output from the sample line sheet (measured, not mocked) */}
        <section
          id="sample"
          className="border-y border-[#E6E6E1] bg-white py-16 sm:py-20 lg:py-[104px]"
        >
          <div className={CONTAINER}>
            <div data-reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
              <div className="max-w-[640px]">
                <h2 className={SECTION_TITLE}>A real run on our sample line sheet</h2>
                <p className={SECTION_LEAD}>
                  We put the 3-page sample through CatalogToCSV. The rows at the
                  top of this page and the products below are part of what it
                  produced.
                </p>
              </div>
              <a
                href="/sample-wholesale-line-sheet.pdf"
                target="_blank"
                rel="noopener"
                className="inline-flex h-11 shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-full border border-[#D9D9D3] bg-white px-4 text-[14.5px] font-semibold text-[#16181A] transition hover:border-[#16181A] md:self-auto"
              >
                Open the sample PDF
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-4 w-4"
                >
                  <path d="M7 17 17 7" />
                  <path d="M8 7h9v9" />
                </svg>
              </a>
            </div>

            <dl data-reveal="stagger" className="mt-11 grid grid-cols-2 gap-x-8 lg:grid-cols-4">
              {SAMPLE_STATS.map((stat) => (
                <div key={stat.label} className="border-t border-[#16181A] pb-2 pt-[18px]">
                  <dt className="text-sm text-[#5F6468]">{stat.label}</dt>
                  <dd className="mt-1.5 text-[36px] font-semibold leading-[1.1] tracking-[-0.035em] tabular-nums sm:text-[44px] lg:text-[52px]">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            <SampleProducts />

            <h3 data-reveal className="mt-14 text-[15px] font-semibold text-[#16181A]">
              What it handled without being told
            </h3>
            <ul data-reveal="stagger" className="mt-[18px] grid gap-x-9 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {SAMPLE_HANDLED.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[15px] leading-normal text-[#3D4246]"
                >
                  <CheckBadge />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <HowItWorks />
        <WhyNotGenericAi />
        <PricingSection />
        <FaqSection faqs={HOME_FAQS} />
        <ClosingCta />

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

      <SiteFooter />
    </div>
  );
}
