import Link from "next/link";
import CatalogConverter from "@/components/CatalogConverter";
import { GuideTable } from "@/components/GuideLayout";
import ScrollReveal from "@/components/ScrollReveal";
import {
  CONTAINER,
  SECTION_LEAD,
  SECTION_TITLE,
  SiteFooter,
  SiteHeader,
} from "@/components/SiteChrome";
import {
  ClosingCta,
  FaqSection,
  HowItWorks,
  PricingSection,
} from "@/components/TrustSections";
import { getGuide } from "@/lib/guides";
import { isPolarConfigured } from "@/lib/polar";
import type { SeoLandingConfig } from "@/lib/seoLandingData";
import {
  buildShopifyCsvRows,
  buildWooCommerceCsvRows,
} from "@/lib/toShopifyCsv";

const NAV_LINKS = [
  { href: "#use-case", label: "Use case" },
  { href: "#how", label: "How it works" },
  { href: "#example", label: "Example" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

/** Columns holding codes, shown in monospace so leading zeros stand out. */
const CODE_COLUMNS = new Set([
  "URL handle",
  "SKU",
  "Barcode",
  "GTIN, UPC, EAN, or ISBN",
  "Parent",
]);

function ExampleSection({ config }: { config: SeoLandingConfig }) {
  const { example, defaultPlatform } = config;
  const buildRows =
    defaultPlatform === "woocommerce"
      ? buildWooCommerceCsvRows
      : buildShopifyCsvRows;
  const [header, ...body] = buildRows(example.catalog, example.options);
  const picked = example.columns.map((name) => {
    const index = header.indexOf(name);
    if (index < 0) throw new Error(`Unknown CSV column in example: ${name}`);
    return index;
  });
  const platformName = defaultPlatform === "woocommerce" ? "WooCommerce" : "Shopify";
  const guides = config.relatedGuides.map(getGuide);

  return (
    <section
      id="example"
      className="border-y border-[#E6E6E1] bg-white py-16 sm:py-20 lg:py-[104px]"
    >
      <div className={CONTAINER}>
        <h2 data-reveal className={`${SECTION_TITLE} max-w-[760px]`}>
          {example.heading}
        </h2>
        <p data-reveal className={SECTION_LEAD}>
          {example.intro}
        </p>

        <div data-reveal className="mt-10">
          <h3 className="text-[14.5px] font-semibold text-[#5F6468]">
            As printed in the PDF
          </h3>
          <pre className="mt-3 overflow-x-auto rounded-[10px] border border-[#E6E6E1] bg-[#FAF8F4] p-4 font-mono text-[13px] leading-[1.7] text-[#16181A]">
            {example.sourceLines.join("\n")}
          </pre>
        </div>

        <div data-reveal className="mt-9">
          <h3 className="text-[14.5px] font-semibold text-[#5F6468]">
            Rows in the {platformName} CSV (selected columns)
          </h3>
          <GuideTable
            head={example.columns}
            rows={body.map((row) => picked.map((i) => row[i]))}
            mono={example.columns.flatMap((name, i) =>
              CODE_COLUMNS.has(name) ? [i] : []
            )}
            nowrap
          />
        </div>

        <ul data-reveal="stagger" className="mt-10 grid gap-x-9 gap-y-6 md:grid-cols-2">
          {example.notes.map((note) => (
            <li
              key={note}
              className="border-t border-[#D9D9D3] pt-4 text-[15px] leading-relaxed text-pretty text-[#3D4246]"
            >
              {note}
            </li>
          ))}
        </ul>

        {guides.length > 0 && (
          <nav aria-label="Related guides" className="mt-12">
            <h3 className="text-[15px] font-semibold text-[#16181A]">
              Guides for this kind of file
            </h3>
            <ul className="mt-3 space-y-2.5 text-[15.5px]">
              {guides.map((guide) => (
                <li key={guide.slug}>
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="font-medium text-[#17483A] underline decoration-[#17483A]/35 underline-offset-[3px] hover:decoration-[#17483A]"
                  >
                    {guide.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </section>
  );
}

export default function SeoLandingTemplate({
  config,
}: {
  config: SeoLandingConfig;
}) {
  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#16181A]">
      <SiteHeader links={NAV_LINKS} />
      <ScrollReveal />

      <main>
        <div className={`${CONTAINER} pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pb-[104px] lg:pt-[88px]`}>
          <CatalogConverter
            isPaymentLive={isPolarConfigured()}
            defaultPlatform={config.defaultPlatform}
            heroTitle={config.heroTitle}
            heroSubtitle={config.heroSubtitle}
          />
        </div>

        {/* Tailored use-case breakdown */}
        <section
          id="use-case"
          className="border-y border-[#E6E6E1] bg-white py-16 sm:py-20 lg:py-[104px]"
        >
          <div className={CONTAINER}>
            <p className="text-[14.5px] font-semibold text-[#17483A]">
              {config.eyebrow}
            </p>
            <h2 data-reveal className={`${SECTION_TITLE} mt-3 max-w-[760px]`}>
              {config.sectionHeading}
            </h2>

            <div data-reveal="stagger" className="mt-10 grid gap-x-9 gap-y-8 md:grid-cols-3">
              {config.highlights.map((item) => (
                <div key={item.title} className="border-t border-[#D9D9D3] pt-5">
                  <h3 className="text-[18px] font-semibold tracking-[-0.012em] text-[#16181A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-pretty text-[#5F6468]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <HowItWorks />
        {/*
          A worked example and page-specific FAQs instead of the home page's
          comparison and general FAQs: those made every landing page mostly a
          copy of the home page, and Google held them back from its index.
        */}
        <ExampleSection config={config} />
        <PricingSection />
        <FaqSection faqs={config.faqs} />
        <ClosingCta />
      </main>

      <SiteFooter />
    </div>
  );
}
