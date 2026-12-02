import Link from "next/link";
import CatalogConverter from "@/components/CatalogConverter";
import { isPolarConfigured } from "@/lib/polar";

export const dynamic = "force-dynamic";

function BrandMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.5 3.5H16.5L21.5 8.5V23C21.5 23.8284 20.8284 24.5 20 24.5H6.5C5.67157 24.5 5 23.8284 5 23V5C5 4.17157 5.67157 3.5 6.5 3.5Z"
        stroke="#1A4735"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="#FFFDF9"
      />
      <path
        d="M16 3.5V9H21.5"
        stroke="#1A4735"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line
        x1="8.5"
        y1="13"
        x2="18"
        y2="13"
        stroke="#1A4735"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="8.5"
        y1="16.8"
        x2="18"
        y2="16.8"
        stroke="#1A4735"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="8.5"
        y1="20.6"
        x2="14.5"
        y2="20.6"
        stroke="#1A4735"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F7F3EA] text-[#191815]">
      <div className="mx-auto flex min-h-screen max-w-[1080px] flex-col px-6 sm:px-10">
        {/* Minimalist Editorial Header */}
        <header className="flex items-center justify-between border-b border-[#D7D0C1] py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="h-6 w-6" />
            <span className="font-editorial text-[22px] font-bold tracking-tight text-[#191815]">
              CatalogToCSV
            </span>
          </Link>

          <span className="font-editorial text-[15px] italic text-[#3F3C36]">
            No account needed
          </span>
        </header>

        {/* Main Hero + Interactive Converter */}
        <main className="flex-1 py-10 sm:py-14">
          <CatalogConverter isPaymentLive={isPolarConfigured()} />
        </main>

        {/* Horizontal "How it works" Strip */}
        <section className="border-t border-b border-[#D7D0C1] py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center sm:gap-0">
            <div className="sm:col-span-3 sm:pr-5">
              <h2 className="font-editorial text-[22px] font-bold text-[#1A4735]">
                How it works
              </h2>
            </div>

            <div className="font-editorial text-[16px] text-[#2A2824] sm:col-span-3 sm:border-l sm:border-[#D7D0C1] sm:px-5">
              Upload your supplier PDF
            </div>

            <div className="font-editorial text-[16px] text-[#2A2824] sm:col-span-3 sm:border-l sm:border-[#D7D0C1] sm:px-5">
              Review products and prices
            </div>

            <div className="font-editorial text-[16px] text-[#2A2824] sm:col-span-3 sm:border-l sm:border-[#D7D0C1] sm:pl-5">
              Download and import to Shopify
            </div>
          </div>
        </section>

        {/* Minimalist Editorial Footer */}
        <footer className="flex flex-col items-center justify-between gap-3 py-6 sm:flex-row">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark className="h-5 w-5" />
            <span className="font-editorial text-[17px] font-bold text-[#191815]">
              CatalogToCSV
            </span>
          </Link>

          <nav className="flex items-center gap-6 font-editorial text-[14px] text-[#3F3C36]">
            <Link href="/privacy" className="transition hover:text-[#1A4735]">
              Privacy
            </Link>
            <Link href="/terms" className="transition hover:text-[#1A4735]">
              Terms
            </Link>
            <Link href="/refund" className="transition hover:text-[#1A4735]">
              Refunds
            </Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
