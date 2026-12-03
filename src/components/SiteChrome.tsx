import Link from "next/link";
import { GUIDES } from "@/lib/guides";
import { CONTACT_EMAIL } from "@/lib/site";

export function BrandMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.5 3.5H16.5L21.5 8.5V23C21.5 23.83 20.83 24.5 20 24.5H6.5C5.67 24.5 5 23.83 5 23V5C5 4.17 5.67 3.5 6.5 3.5Z"
        stroke="#17483A"
        strokeWidth="1.7"
        strokeLinejoin="round"
        fill="#FFFFFF"
      />
      <path
        d="M16 3.5V9H21.5"
        stroke="#17483A"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 13H18M8.5 16.8H18M8.5 20.6H14.5"
        stroke="#17483A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface NavLink {
  href: string;
  label: string;
}

export const CONTAINER = "mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10";

const primaryButtonSmall =
  "inline-flex h-10 items-center whitespace-nowrap rounded-[9px] bg-[#17483A] px-4 text-sm font-semibold text-white transition hover:bg-[#113A2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17483A]";

/**
 * Pages with the converter show no header button: the upload box sits right
 * below it. Pages without one (legal) get a link back to the converter.
 */
export function SiteHeader({
  links = [],
  showConvertLink = false,
}: {
  links?: NavLink[];
  showConvertLink?: boolean;
}) {
  return (
    <header className="border-b border-[#E6E6E1] bg-[#FBFBFA]">
      <div className={`${CONTAINER} flex h-[68px] items-center justify-between gap-4`}>
        <Link href="/" className="flex items-center gap-2.5 text-[#16181A]">
          <BrandMark className="h-6 w-6" />
          <span className="text-[17px] font-[650] tracking-[-0.015em]">
            CatalogToCSV
          </span>
        </Link>

        <div className="flex items-center gap-7">
          {links.length > 0 && (
            <nav
              aria-label="Sections"
              className="hidden items-center gap-7 text-[14.5px] text-[#3D4246] md:flex"
            >
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="whitespace-nowrap transition hover:text-[#16181A]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          )}
          {showConvertLink && (
            <Link href="/" className={primaryButtonSmall}>
              Convert a PDF
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

const CONVERTER_LINKS: NavLink[] = [
  { href: "/pdf-price-list-to-shopify", label: "Price lists to Shopify" },
  { href: "/lookbook-pdf-to-shopify", label: "Lookbooks to Shopify" },
  { href: "/invoice-pdf-to-shopify-csv", label: "Invoices to Shopify CSV" },
  { href: "/pdf-to-woocommerce-csv", label: "PDF to WooCommerce" },
];

const GUIDE_LINKS: NavLink[] = GUIDES.map((guide) => ({
  href: `/guides/${guide.slug}`,
  label: guide.label,
}));

const POLICY_LINKS: NavLink[] = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refund", label: "Refunds" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-[#E6E6E1]">
      <div
        className={`${CONTAINER} flex flex-col justify-between gap-10 pb-12 pt-10 sm:flex-row`}
      >
        <div>
          <Link href="/" className="inline-flex items-center gap-2 text-[#16181A]">
            <BrandMark className="h-5 w-5" />
            <span className="text-[15.5px] font-[650] tracking-[-0.01em]">
              CatalogToCSV
            </span>
          </Link>
          <p className="mt-3 text-[13.5px] text-[#5F6468]">
            © {new Date().getFullYear()} CatalogToCSV
          </p>
        </div>

        <div className="flex flex-wrap gap-x-16 gap-y-8 text-[14.5px]">
          <nav aria-label="Converters" className="flex flex-col gap-2.5">
            <span className="text-[13px] font-semibold text-[#16181A]">Converters</span>
            {CONVERTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[#5F6468] transition hover:text-[#16181A]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Guides" className="flex flex-col gap-2.5">
            <span className="text-[13px] font-semibold text-[#16181A]">Guides</span>
            {GUIDE_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[#5F6468] transition hover:text-[#16181A]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Policies" className="flex flex-col gap-2.5">
            <span className="text-[13px] font-semibold text-[#16181A]">Policies</span>
            {POLICY_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[#5F6468] transition hover:text-[#16181A]"
              >
                {link.label}
              </Link>
            ))}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-[#5F6468] transition hover:text-[#16181A]"
            >
              Contact
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}

/** Shared section heading style. */
export const SECTION_TITLE =
  "text-[28px] font-[650] leading-[1.12] tracking-[-0.028em] text-balance text-[#16181A] sm:text-[34px] lg:text-[40px]";

export const SECTION_LEAD =
  "mt-3.5 max-w-[620px] text-[16.5px] leading-relaxed text-pretty text-[#3D4246]";
