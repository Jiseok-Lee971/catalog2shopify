import { CONTACT_EMAIL } from "@/components/LegalLayout";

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
    a: "Every product in that one PDF, an in-browser editor to fix any title, SKU, option, or price, and unlimited Shopify and WooCommerce CSV downloads of it. No subscription and no account.",
  },
  {
    q: "What happens to my PDF?",
    a: "It is processed in memory and not stored by us. Its pages are sent to Google's Gemini API only to extract product data. Payment is handled by Polar; we never see your card.",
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
    label: "Markup & rounding",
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
    <section className="mt-14 border-t border-[#D7D0C1] pt-12">
      <p className="font-mono text-[11px] uppercase tracking-widest text-[#7E2B27]">
        Why not a general AI chat?
      </p>
      <h2 className="font-editorial mt-1 text-[28px] font-bold leading-tight text-[#191815]">
        Built for one job: a CSV Shopify accepts on the first try
      </h2>

      <div className="mt-6 overflow-hidden rounded-lg border border-[#D8D1C4] bg-[#FFFDF9]">
        <div className="hidden grid-cols-12 border-b border-[#DCD5C7] bg-[#EFECE3] px-4 py-2.5 font-mono text-[11px] font-semibold text-[#3F3C36] sm:grid">
          <span className="col-span-2" />
          <span className="col-span-5">Pasting into a chat tool</span>
          <span className="col-span-5 text-[#1A4735]">CatalogToCSV</span>
        </div>
        <div className="divide-y divide-[#ECE7DC]">
          {COMPARISON_ROWS.map((row) => (
            <div
              key={row.label}
              className="grid gap-1.5 px-4 py-3 text-[13px] leading-relaxed sm:grid-cols-12 sm:gap-0"
            >
              <span className="font-semibold text-[#191815] sm:col-span-2">
                {row.label}
              </span>
              <span className="text-[#6B665C] sm:col-span-5 sm:pr-4">
                <span className="font-mono text-[10px] uppercase text-[#9A9385] sm:hidden">
                  Chat ·{" "}
                </span>
                {row.chat}
              </span>
              <span className="text-[#1A4735] sm:col-span-5">
                <span className="font-mono text-[10px] uppercase sm:hidden">
                  Ours ·{" "}
                </span>
                {row.ours}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TrustStrip() {
  const items = [
    {
      title: "Free preview first",
      body: "See up to 5 real products from your own PDF before you pay anything.",
    },
    {
      title: "14-day refund",
      body: "If extraction fails or the file is unusable, you get your money back.",
    },
    {
      title: "Not stored",
      body: "Files are processed in memory and sent to Google's Gemini API only for extraction.",
    },
    {
      title: "A real person",
      body: "Built and supported by an independent developer. Questions go straight to them.",
    },
  ];

  return (
    <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.title}
          className="rounded-lg border border-[#DCD5C7] bg-[#FAF7F0] p-4"
        >
          <h3 className="font-editorial text-[17px] font-bold text-[#1A4735]">
            {item.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#5A554C]">
            {item.body}
          </p>
        </div>
      ))}
      <p className="text-xs text-[#6B665C] sm:col-span-2 lg:col-span-4">
        Questions or a PDF that didn&apos;t convert well? Email{" "}
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="font-semibold text-[#1A4735] underline decoration-[#1A4735]/30 underline-offset-2"
        >
          {CONTACT_EMAIL}
        </a>
        .
      </p>
    </section>
  );
}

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
    <section className="mt-12 border-t border-[#D7D0C1] pt-10">
      <h2 className="font-editorial text-[24px] font-bold text-[#191815]">
        Frequently asked questions
      </h2>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {faqs.map((faq) => (
          <div
            key={faq.q}
            className="rounded-lg border border-[#DCD5C7] bg-[#FAF7F0] p-5"
          >
            <h3 className="text-sm font-semibold text-[#191815]">{faq.q}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5A554C]">
              {faq.a}
            </p>
          </div>
        ))}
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
