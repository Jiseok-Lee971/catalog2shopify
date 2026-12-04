// Hero visual: part of page 1 of public/sample-wholesale-line-sheet.pdf (its
// copy and the photo printed on it) and the rows CatalogToCSV actually produced
// for it (default rules: 2x markup).
// Highlighted values in the excerpt are the ones that land in the table.
import Image from "next/image";
import dripperWide from "@/assets/sample-products/dripper-wide.jpg";

const ROWS = [
  { finish: "Matte White", size: "1-2 Cup", sku: "00340-WHT-S", cost: "16.50", price: "33.00" },
  { finish: "Matte White", size: "3-4 Cup", sku: "00340-WHT-L", cost: "19.50", price: "39.00" },
  { finish: "Raw Terracotta", size: "1-2 Cup", sku: "00340-TER-S", cost: "16.50", price: "33.00" },
  { finish: "Raw Terracotta", size: "3-4 Cup", sku: "00340-TER-L", cost: "19.50", price: "39.00" },
];

function Mark({ children, mono = false }: { children: React.ReactNode; mono?: boolean }) {
  return (
    <mark
      className={`whitespace-nowrap rounded-[4px] bg-[#E9F0EC] px-1 py-px text-inherit ${
        mono ? "font-mono text-[13px]" : ""
      }`}
    >
      {children}
    </mark>
  );
}

export default function SampleRunDemo() {
  return (
    <figure
      aria-label="Part of a supplier PDF and the Shopify CSV rows CatalogToCSV made from it"
      className="bg-dot-grid m-0 rounded-[20px] border border-[#E6E6E1] bg-[#F1F2EF] p-3.5 sm:p-6"
    >
      {/* Source: excerpt of the supplier PDF */}
      <div className="rounded-[10px] border border-[#E3E3DD] bg-white px-5 pb-14 pt-[18px] shadow-[0_1px_2px_rgba(16,24,20,0.04),0_10px_28px_-18px_rgba(16,24,20,0.22)] sm:mr-6">
        <div className="flex items-center justify-between gap-3 border-b border-[#EEEEE9] pb-3">
          <span className="flex min-w-0 items-center gap-2 text-[12.5px] font-semibold text-[#3D4246]">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#686D71"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0"
            >
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
            </svg>
            <span className="truncate">Alder &amp; Pine Supply Co. line sheet</span>
          </span>
          <span className="whitespace-nowrap text-[12px] text-[#686D71]">Page 1 of 3</span>
        </div>

        <p className="mt-3.5 text-[13px] leading-relaxed text-[#686D71] line-through decoration-[#A9ADA8]">
          Opening order minimum $300.00. Free freight on orders over $1,000.
          Net 30 for approved accounts.
        </p>
        <p className="mt-4 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#3D4246]">
          Artisan Coffee Collection
        </p>
        <Image
          src={dripperWide}
          alt="Kyoto Ceramic Pour-Over Dripper in Matte White and Raw Terracotta"
          placeholder="blur"
          loading="eager"
          sizes="(min-width: 640px) 300px, 80vw"
          className="mt-2.5 h-auto w-full max-w-[300px] rounded-md bg-[#F2ECE3]"
        />
        <p className="mt-3 font-[family-name:var(--font-document)] text-[15px] leading-[1.65] text-pretty text-[#2E3235]">
          Our <strong className="font-bold text-[#16181A]">Kyoto Ceramic Pour-Over Dripper</strong>{" "}
          comes in two finishes and two sizes. In Matte White, the 1-2 Cup (code{" "}
          <Mark mono>00340-WHT-S</Mark>) is <Mark>$16.50</Mark>, while the 3-4
          Cup (<Mark mono>00340-WHT-L</Mark>) is <Mark>$19.50</Mark>. In Raw
          Terracotta, the 1-2 Cup (<Mark mono>00340-TER-S</Mark>) is $16.50 and
          the 3-4 Cup (<Mark mono>00340-TER-L</Mark>) is $19.50.
        </p>
      </div>

      {/* Result: the CSV rows */}
      <div className="relative -mt-[34px] overflow-hidden rounded-xl border border-[#DADBD5] bg-white shadow-[0_1px_2px_rgba(16,24,20,0.05),0_28px_56px_-28px_rgba(16,24,20,0.32)] sm:ml-6">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[#ECECE7] bg-[#FAFAF8] px-4 py-3">
          <span className="flex min-w-0 items-center gap-2 font-mono text-[12.5px] font-medium text-[#17483A]">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M3 10h18M9 4v16" />
            </svg>
            <span className="truncate">sample-line-sheet-shopify.csv</span>
          </span>
          <span className="whitespace-nowrap rounded-full bg-[#E9F0EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#17483A]">
            1 product, 4 variants
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left text-[13px] tabular-nums">
            <thead>
              <tr className="bg-[#F6F6F3] text-[12px] text-[#5F6468]">
                <th className="border-b border-[#ECECE7] px-4 py-2.5 font-semibold">Title</th>
                <th className="border-b border-[#ECECE7] px-2.5 py-2.5 font-semibold">Option1</th>
                <th className="border-b border-[#ECECE7] px-2.5 py-2.5 font-semibold">Option2</th>
                <th className="border-b border-[#ECECE7] px-2.5 py-2.5 font-semibold">SKU</th>
                <th className="border-b border-[#ECECE7] px-2.5 py-2.5 text-right font-semibold">Cost</th>
                <th className="border-b border-[#ECECE7] py-2.5 pl-3 pr-4 text-right font-semibold">Price</th>
              </tr>
            </thead>
            <tbody className="text-[#16181A]">
              {ROWS.map((row, i) => (
                <tr key={row.sku} className={i > 0 ? "border-t border-[#F0F0EC]" : undefined}>
                  <td className="max-w-[150px] px-4 py-2.5 font-semibold leading-snug">
                    {i === 0 ? "Kyoto Ceramic Pour-Over Dripper" : ""}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5">{row.finish}</td>
                  <td className="whitespace-nowrap px-2.5 py-2.5">{row.size}</td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-[12.5px]">{row.sku}</td>
                  <td className="px-3 py-2.5 text-right text-[#5F6468]">{row.cost}</td>
                  <td className="py-2.5 pl-3 pr-4 text-right font-semibold">{row.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="border-t border-[#ECECE7] bg-[#FAFAF8] px-4 py-2.5 text-[12.5px] text-[#5F6468]">
          Imports as Draft. Default rules: 2x markup, MSRP when listed.
        </p>
      </div>
    </figure>
  );
}
