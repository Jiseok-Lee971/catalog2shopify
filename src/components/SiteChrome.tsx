import Link from "next/link";
import { GUIDES } from "@/lib/guides";
import { CONTACT_EMAIL } from "@/lib/site";

/** Text logo: the serif half is the catalog, the mono half is the file. */
export function Wordmark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      className={`inline-flex items-baseline ${size === "md" ? "text-[19px]" : "text-[16.5px]"}`}
    >
      <span className="font-display font-semibold tracking-[-0.01em] text-[#16181A]">
        Catalog
      </span>
      <span className="ml-[1px] font-mono text-[0.86em] font-medium text-[#17483A]">
        ToCSV
      </span>
    </span>
  );
}

export interface NavLink {
  href: string;
  label: string;
}

export const CONTAINER = "mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10";

const primaryButtonSmall =
  "inline-flex h-10 items-center whitespace-nowrap rounded-full bg-[#17483A] px-4 text-sm font-semibold text-white transition hover:bg-[#113A2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17483A]";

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
    <header className="border-b border-[#E6E6E1] bg-[#FAF8F4]">
      <div className={`${CONTAINER} flex h-[68px] items-center justify-between gap-4`}>
        <Link href="/" aria-label="CatalogToCSV home" className="flex items-center">
          <Wordmark />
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

const TOOL_LINKS: NavLink[] = [
  { href: "/shopify-csv-checker", label: "Shopify CSV checker" },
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
          <Link href="/" aria-label="CatalogToCSV home" className="inline-flex items-center">
            <Wordmark size="sm" />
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
          <nav aria-label="Free tools" className="flex flex-col gap-2.5">
            <span className="text-[13px] font-semibold text-[#16181A]">Free tools</span>
            {TOOL_LINKS.map((link) => (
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
  "font-display text-[30px] font-normal leading-[1.1] tracking-[-0.018em] text-balance text-[#16181A] sm:text-[38px] lg:text-[46px]";

export const SECTION_LEAD =
  "mt-3.5 max-w-[620px] text-[16.5px] leading-relaxed text-pretty text-[#3D4246]";
