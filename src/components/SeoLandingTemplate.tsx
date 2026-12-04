import CatalogConverter from "@/components/CatalogConverter";
import ScrollReveal from "@/components/ScrollReveal";
import {
  CONTAINER,
  SECTION_TITLE,
  SiteFooter,
  SiteHeader,
} from "@/components/SiteChrome";
import {
  ClosingCta,
  FaqSection,
  HOME_FAQS,
  HowItWorks,
  PricingSection,
  WhyNotGenericAi,
} from "@/components/TrustSections";
import { isPolarConfigured } from "@/lib/polar";
import type { SeoLandingConfig } from "@/lib/seoLandingData";

const NAV_LINKS = [
  { href: "#use-case", label: "Use case" },
  { href: "#how", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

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
        <WhyNotGenericAi />
        <PricingSection />

        {/* Tailored FAQ first, then the general questions every visitor asks */}
        <FaqSection
          faqs={[
            ...config.faqs,
            ...HOME_FAQS.filter(
              (faq) => !config.faqs.some((own) => own.q === faq.q)
            ),
          ]}
        />
        <ClosingCta />
      </main>

      <SiteFooter />
    </div>
  );
}
