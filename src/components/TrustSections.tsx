import {
  OpenPickerButton,
  TrySampleButton,
} from "@/components/ConverterTriggers";
import { CONTAINER, SECTION_LEAD, SECTION_TITLE } from "@/components/SiteChrome";
import { CONTACT_EMAIL } from "@/lib/site";

export interface FaqItem {
  q: string;
  a: string;
}

export const HOME_FAQS: FaqItem[] = [
  {
    q: "Why not just paste my PDF into ChatGPT?",
    a: "You can, and for a one-page list it may be enough. On longer catalogs, general chat tools can stop partway or skip rows, and you still have to rebuild their answer into Shopify's exact import template. CatalogToCSV reads every page in small chunks, then builds the CSV with code, so headers, variant rows, handles, and pricing rules come out the same way every time.",
  },
  {
    q: "Does it include product photos?",
    a: "Not yet. The CSV has titles, descriptions, options, SKUs, barcodes, costs, prices, weights, and tags, but no image URLs. Products import as Draft so you can add photos in Shopify before publishing.",
  },
  {
    q: "What do I get for $5.99?",
    a: "Every product in that one PDF, an in-browser editor to fix any title, SKU, option, or price, and unlimited Shopify and WooCommerce CSV downloads of it in the same browser. On another device, re-upload the same PDF with your recovery ID within 24 hours of paying. No subscription and no account.",
  },
  {
    q: "What happens to my PDF?",
    a: "The file is processed in memory and never saved on our servers. Its pages are sent to Google's Gemini API only to extract product data. Payment is handled by Polar, so we never see your card; the receipt keeps the file name and a fingerprint of the file so the payment unlocks only that PDF.",
  },
  {
    q: "What if the extraction is wrong?",
    a: "Preview up to 5 products free before paying. After paying you can correct anything in the editor, and if extraction fails or the file is unusable, you get a full refund within 14 days.",
  },
  {
    q: "Will it publish anything to my store?",
    a: "No. You download a CSV and import it yourself under Products → Import. Every product is set to Draft, and no Shopify login or app permissions are needed.",
  },
];

/* ---------- small building blocks ---------- */

const SECTION_PAD = "py-16 sm:py-20 lg:py-[104px]";
const WHITE_BAND = "border-y border-[#E6E6E1] bg-white";


export function CheckBadge() {
  return (
    <span className="mt-px flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#E9F0EC] text-[#17483A]">
      <CheckIcon className="h-[13px] w-[13px]" strokeWidth={2.6} />
    </span>
  );
}

export function CheckIcon({
  className = "h-4 w-4",
  strokeWidth = 2.4,
}: {
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function MinusIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14" />
    </svg>
  );
}

/* ---------- How it works ---------- */

const STEPS = [
  {
    title: "Upload the PDF",
    body: "Line sheets, price lists, lookbooks or invoices, up to 25 MB. No account needed.",
  },
  {
    title: "Check the products",
    body: "See up to 5 products free. After paying, fix any title, SKU, option or price in the editor.",
  },
  {
    title: "Import to Shopify",
    body: "Upload the CSV under Products → Import. Every product arrives as Draft.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className={SECTION_PAD}>
      <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16`}>
        <div data-reveal>
          <h2 className={SECTION_TITLE}>How it works</h2>
          <p className={SECTION_LEAD}>
            No account and no app to install. Nothing touches your store until
            you import the file yourself.
          </p>
        </div>
        <ol data-reveal="stagger" className="divide-y divide-[#E6E6E1] border-y border-[#E6E6E1]">
          {STEPS.map((step) => (
            <li key={step.title} className="py-6 sm:grid sm:grid-cols-[200px_1fr] sm:gap-8">
              <h3 className="text-[17px] font-semibold text-[#16181A]">{step.title}</h3>
              <p className="mt-1.5 text-[15.5px] leading-relaxed text-pretty text-[#5F6468] sm:mt-0">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Chat tool comparison ---------- */

const COMPARISON_ROWS: { label: string; chat: string; ours: string }[] = [
  {
    label: "Output",
    chat: "Text or a table you copy into a spreadsheet and map to Shopify's columns",
    ours: "A file in Shopify's product import template (or WooCommerce's), ready for Products → Import",
  },
  {
    label: "Long catalogs",
    chat: "May stop partway or summarize on 20+ pages",
    ours: "Every page read in small chunks, then merged",
  },
  {
    label: "Variants",
    chat: "Often one row per item; grouping depends on your prompt",
    ours: "Colors and sizes grouped under one product with Option1/Option2 rows",
  },
  {
    label: "Tiered prices",
    chat: "May pick the bulk price",
    ours: "Uses the smallest-quantity tier as your cost",
  },
  {
    label: "Markup and rounding",
    chat: "Arithmetic done by the model",
    ours: "Applied by code: markup, .99/.95 endings, MSRP as compare-at",
  },
  {
    label: "Safety",
    chat: "Whatever you paste in",
    ours: "Everything imports as Draft; missing fields are left blank rather than guessed",
  },
];

export function WhyNotGenericAi() {
  return (
    <section id="compare" className={`${WHITE_BAND} ${SECTION_PAD}`}>
      <div className={CONTAINER}>
        <h2 data-reveal className={`${SECTION_TITLE} max-w-[720px]`}>
          Why not just paste the PDF into a chat tool?
        </h2>
        <p data-reveal className={SECTION_LEAD}>
          For a one-page list, that can work. For a real catalog, here is where
          the two differ.
        </p>

        <div data-reveal className="mt-10 overflow-hidden rounded-[14px] border border-[#E3E3DD]">
          <div className="hidden grid-cols-[minmax(140px,1fr)_3fr_3fr] gap-8 bg-[#F6F6F3] px-6 py-3.5 text-[13px] font-semibold text-[#5F6468] md:grid">
            <span />
            <span className="flex items-center gap-2">
              <MinusIcon className="h-3.5 w-3.5 text-[#8A8E89]" />
              Pasting into a chat tool
            </span>
            <span className="flex items-center gap-2 text-[#17483A]">
              <CheckIcon className="h-3.5 w-3.5" strokeWidth={2.6} />
              CatalogToCSV
            </span>
          </div>

          {COMPARISON_ROWS.map((row, i) => (
            <div
              key={row.label}
              className={`grid gap-2 px-5 py-[18px] text-[15px] leading-relaxed sm:px-6 md:grid-cols-[minmax(140px,1fr)_3fr_3fr] md:gap-8 ${
                i > 0 ? "border-t border-[#ECECE7]" : "md:border-t md:border-[#ECECE7]"
              }`}
            >
              <span className="font-semibold text-[#16181A]">{row.label}</span>
              <span className="flex gap-2.5 text-[#5F6468]">
                <MinusIcon className="mt-[5px] h-3.5 w-3.5 shrink-0 text-[#8A8E89]" />
                <span>
                  <span className="sr-only">Chat tool: </span>
                  {row.chat}
                </span>
              </span>
              <span className="flex gap-2.5 text-[#16181A]">
                <CheckIcon
                  className="mt-[5px] h-3.5 w-3.5 shrink-0 text-[#17483A]"
                  strokeWidth={2.6}
                />
                <span>
                  <span className="sr-only">CatalogToCSV: </span>
                  {row.ours}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Pricing and trust ---------- */

const PRICE_INCLUDES = [
  "Every product in that one PDF",
  "An in-browser editor to fix any title, SKU, option or price",
  "Unlimited Shopify and WooCommerce CSV downloads in the same browser",
];

const TRUST_ITEMS: { title: string; body: string }[] = [
  {
    title: "Free preview first.",
    body: "See up to 5 real products from your own PDF before you pay anything.",
  },
  {
    title: "14-day refund.",
    body: "If extraction fails or the file is unusable, you get your money back.",
  },
  {
    title: "Not stored.",
    body: "Files are processed in memory, never saved on our servers, and sent to Google's Gemini API only for extraction.",
  },
];

/**
 * The person behind the product. Shows initials until a real photo is added:
 * pass `photoSrc` (e.g. "/founder.jpg") to swap the monogram for it.
 */
export function FounderNote({ photoSrc }: { photoSrc?: string }) {
  return (
    <figure className="rounded-2xl border border-[#E3E3DD] bg-[#F6F6F3] p-6 sm:p-7">
      <blockquote className="text-[16px] leading-[1.7] text-pretty text-[#3D4246]">
        <p>
          I build and run CatalogToCSV on my own. It exists because turning a
          supplier PDF into a Shopify import usually means retyping every SKU,
          size and price by hand.
        </p>
        <p className="mt-3">
          If a PDF doesn&apos;t convert well, send it to me and I&apos;ll look at
          it myself.
        </p>
      </blockquote>
      <figcaption className="mt-5 flex items-center gap-3.5">
        {photoSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoSrc}
            alt="JSLEE"
            width={44}
            height={44}
            className="h-11 w-11 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-display flex h-11 w-11 items-center justify-center rounded-full bg-[#17483A] text-[15px] font-semibold tracking-[0.02em] text-white"
          >
            JS
          </span>
        )}
        <span className="text-[14.5px] leading-snug">
          <span className="block font-semibold text-[#16181A]">JSLEE</span>
          <span className="block text-[#5F6468]">
            Maker of CatalogToCSV ·{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-[#17483A] underline decoration-[#17483A]/35 underline-offset-[3px] hover:decoration-[#17483A]"
            >
              {CONTACT_EMAIL}
            </a>
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export function PricingSection() {
  return (
    <section id="pricing" className={SECTION_PAD}>
      <div className={CONTAINER}>
        <h2 data-reveal className={`${SECTION_TITLE} max-w-[680px]`}>
          Pay per file, after you&apos;ve seen the result
        </h2>

        <div className="mt-10 flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-14">
          <div data-reveal className="w-full max-w-[440px] shrink-0 rounded-2xl border border-[#DADBD5] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,20,0.04),0_18px_40px_-28px_rgba(16,24,20,0.28)] sm:p-[34px]">
            <p className="text-sm font-semibold text-[#17483A]">One PDF, one price</p>
            <p className="mt-3.5 flex items-baseline gap-2.5">
              <span className="text-[56px] font-semibold leading-none tracking-[-0.04em] text-[#16181A] tabular-nums">
                $5.99
              </span>
              <span className="text-[15px] text-[#5F6468]">per file</span>
            </p>
            <p className="mt-2.5 text-[15px] text-[#3D4246]">
              No subscription and no account.
            </p>
            <ul className="mt-6 flex flex-col gap-3 border-t border-[#ECECE7] pt-[22px]">
              {PRICE_INCLUDES.map((item) => (
                <li key={item} className="flex gap-2.5 text-[15px] leading-normal text-[#16181A]">
                  <CheckIcon className="mt-[3px] h-4 w-4 shrink-0 text-[#17483A]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 rounded-lg bg-[#F3F7F5] px-3.5 py-2.5 text-[13.5px] text-[#17483A]">
              Preview up to 5 products free before paying.
            </p>
          </div>

          <div data-reveal className="min-w-0 flex-1">
            <ul className="space-y-3 text-[15.5px] leading-relaxed text-pretty text-[#5F6468]">
              {TRUST_ITEMS.map((item) => (
                <li key={item.title}>
                  <strong className="font-semibold text-[#16181A]">{item.title}</strong>{" "}
                  {item.body}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <FounderNote />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */

/** Serializes JSON-LD safely for inline <script> tags. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export function FaqSection({ faqs }: { faqs: FaqItem[] }) {
  return (
    <section id="faq" className={`${WHITE_BAND} ${SECTION_PAD}`}>
      <div className={CONTAINER}>
        <h2 data-reveal className={SECTION_TITLE}>Frequently asked questions</h2>
        <div data-reveal="stagger" className="mt-9 grid gap-x-14 md:grid-cols-2">
          {faqs.map((faq) => (
            <div key={faq.q} className="border-t border-[#E6E6E1] pb-7 pt-[22px]">
              <h3 className="text-[16.5px] font-semibold tracking-[-0.005em] text-[#16181A]">
                {faq.q}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.62] text-pretty text-[#5F6468]">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.q,
            acceptedAnswer: { "@type": "Answer", text: faq.a },
          })),
        }}
      />
    </section>
  );
}

/* ---------- Closing call to action ---------- */

export function ClosingCta() {
  return (
    <section className="py-14 sm:py-20 lg:py-24">
      <div className={CONTAINER}>
        <div data-reveal className="bg-dot-grid-light flex flex-col gap-7 rounded-[20px] bg-[#123A2F] p-8 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:p-16">
          <div className="min-w-0">
            <h2 className="font-display text-[30px] font-normal leading-[1.1] tracking-[-0.018em] text-balance sm:text-[34px] lg:text-[40px]">
              Try it on your own catalog
            </h2>
            <p className="mt-3 text-[16.5px] leading-relaxed text-white/80">
              Preview up to 5 products free. No account needed.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <OpenPickerButton className="inline-flex h-[52px] items-center rounded-full bg-white px-[26px] text-base font-semibold text-[#123A2F] transition hover:bg-[#EEF4F1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" />
            <TrySampleButton className="inline-flex h-11 items-center text-[15px] font-semibold text-white underline decoration-white/45 underline-offset-4 transition hover:decoration-white" />
          </div>
        </div>
      </div>
    </section>
  );
}
