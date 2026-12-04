import Link from "next/link";
import type { ReactNode } from "react";
import { CONTAINER, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { JsonLd } from "@/components/TrustSections";
import { GUIDES, guideUrl, type GuideMeta } from "@/lib/guides";

/** Long-form article styles, applied to plain HTML children. */
const PROSE = [
  "text-[16px] leading-[1.75] text-[#3D4246]",
  "[&_p]:mt-5",
  "[&_h2]:mt-12 [&_h2]:font-display [&_h2]:text-[26px] [&_h2]:font-medium [&_h2]:leading-[1.25] [&_h2]:tracking-[-0.01em] [&_h2]:text-[#16181A]",
  "[&_h3]:mt-8 [&_h3]:text-[18px] [&_h3]:font-semibold [&_h3]:text-[#16181A]",
  "[&_ul]:mt-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6",
  "[&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6",
  "[&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-[#16181A]",
  "[&_a]:font-medium [&_a]:text-[#17483A] [&_a]:underline [&_a]:decoration-[#17483A]/35 [&_a]:underline-offset-[3px] hover:[&_a]:decoration-[#17483A]",
  "[&_code]:rounded [&_code]:bg-[#F1F2EF] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[14px] [&_code]:text-[#16181A]",
  "[&_pre]:mt-5 [&_pre]:overflow-x-auto [&_pre]:rounded-[10px] [&_pre]:border [&_pre]:border-[#E6E6E1] [&_pre]:bg-white [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-[13px] [&_pre]:leading-[1.6]",
  "[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[13px]",
].join(" ");

/** Scrollable table for CSV examples and field mappings. */
export function GuideTable({
  head,
  rows,
  mono = [],
  nowrap = false,
}: {
  head: string[];
  rows: string[][];
  /** Column indexes to show in monospace. */
  mono?: number[];
  /** Keep every cell on one line (wide CSV examples scroll instead). */
  nowrap?: boolean;
}) {
  return (
    <div className="mt-5 overflow-x-auto rounded-[10px] border border-[#E6E6E1] bg-white">
      <table className="w-full border-collapse text-left text-[14px] leading-snug">
        <thead>
          <tr className="bg-[#F6F6F3] text-[13px] text-[#5F6468]">
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap border-b border-[#ECECE7] px-3.5 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-[#16181A]">
          {rows.map((row, i) => (
            <tr key={i} className={i > 0 ? "border-t border-[#F0F0EC]" : undefined}>
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={`px-3.5 py-2.5 align-top ${nowrap ? "whitespace-nowrap" : ""} ${
                    mono.includes(j) ? "whitespace-nowrap font-mono text-[13px]" : ""
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Highlighted aside inside an article. */
export function GuideNote({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 rounded-[10px] border border-[#D5E3DB] bg-[#F1F6F3] px-5 py-4 text-[15px] leading-[1.65] text-[#24302B] [&_p:first-child]:mt-0">
      {children}
    </div>
  );
}

export default function GuideLayout({
  guide,
  children,
}: {
  guide: GuideMeta;
  children: ReactNode;
}) {
  const related = GUIDES.filter((g) => g.slug !== guide.slug);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#16181A]">
      <SiteHeader showConvertLink />

      <main className={`${CONTAINER} flex-1 py-12 sm:py-16`}>
        <article className="mx-auto max-w-[720px]">
          <p className="text-[14px] font-semibold text-[#17483A]">Guide</p>
          <h1 className="font-display mt-2 text-[34px] font-normal leading-[1.15] tracking-[-0.012em] text-balance sm:text-[40px]">
            {guide.title}
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-pretty text-[#3D4246]">
            {guide.description}
          </p>
          <p className="mt-4 text-[13.5px] text-[#5F6468]">
            Updated <time dateTime={guide.updatedAt}>{guide.updatedAt}</time>
          </p>

          <div className={`mt-8 border-t border-[#E6E6E1] pt-3 ${PROSE}`}>{children}</div>

          <aside className="mt-14 rounded-[16px] bg-[#123A2F] p-7 text-white sm:p-9">
            <h2 className="font-display text-[24px] font-normal leading-tight tracking-[-0.01em]">
              Skip the retyping
            </h2>
            <p className="mt-2.5 text-[15.5px] leading-relaxed text-white/80">
              CatalogToCSV reads a supplier PDF and writes the Shopify or
              WooCommerce product CSV for you, with variants grouped and
              barcodes kept as printed. Preview up to 5 products free, then
              $5.99 per file.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                href="/"
                className="inline-flex h-11 items-center rounded-full bg-white px-5 text-[15px] font-semibold text-[#123A2F] transition hover:bg-[#EEF4F1]"
              >
                Convert a PDF
              </Link>
              <a
                href="/sample-wholesale-line-sheet.pdf"
                target="_blank"
                rel="noopener"
                className="text-[15px] font-semibold text-white underline decoration-white/45 underline-offset-4 transition hover:decoration-white"
              >
                See the sample line sheet
              </a>
            </div>
          </aside>

          <nav aria-label="More guides" className="mt-12">
            <h2 className="text-[15px] font-semibold text-[#16181A]">More guides</h2>
            <ul className="mt-3 space-y-2.5 text-[15.5px]">
              {related.map((g) => (
                <li key={g.slug}>
                  <Link
                    href={`/guides/${g.slug}`}
                    className="font-medium text-[#17483A] underline decoration-[#17483A]/35 underline-offset-[3px] hover:decoration-[#17483A]"
                  >
                    {g.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </article>

        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: guide.title,
            description: guide.description,
            datePublished: guide.publishedAt,
            dateModified: guide.updatedAt,
            mainEntityOfPage: guideUrl(guide.slug),
            author: { "@type": "Organization", name: "CatalogToCSV" },
            publisher: { "@type": "Organization", name: "CatalogToCSV" },
          }}
        />
      </main>

      <SiteFooter />
    </div>
  );
}

export function guideMetadata(guide: GuideMeta) {
  return {
    title: `${guide.title} | CatalogToCSV`,
    description: guide.description,
    alternates: { canonical: guideUrl(guide.slug) },
    openGraph: {
      type: "article" as const,
      url: guideUrl(guide.slug),
      title: guide.title,
      description: guide.description,
      // Setting openGraph here replaces the root one, so point at the shared
      // file-based image (src/app/opengraph-image.tsx) explicitly.
      images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
    },
  };
}
