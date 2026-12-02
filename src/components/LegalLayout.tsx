import Link from "next/link";
import type { ReactNode } from "react";

interface LegalLayoutProps {
  eyebrow: string;
  title: string;
  updatedAt: string;
  children: ReactNode;
}

export const CONTACT_EMAIL = "jiseok0719@gmail.com";

export default function LegalLayout({
  eyebrow,
  title,
  updatedAt,
  children,
}: LegalLayoutProps) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-[#DFD8CA] bg-[#F5F2EB]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="font-editorial text-xl font-bold tracking-tight text-[#1A1917] hover:text-[#1E4D3B]"
          >
            CatalogToCSV
          </Link>
          <Link
            href="/"
            className="font-mono text-xs text-[#4A463E] hover:text-[#1A1917]"
          >
            ← Back to Workbench
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
        <div className="rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] p-7 shadow-2xs sm:p-10">
          <p className="font-mono text-[11px] uppercase tracking-widest text-[#B8532A]">
            {eyebrow}
          </p>
          <h1 className="font-editorial mt-2 text-2xl font-bold text-[#1A1917] sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 font-mono text-xs text-[#7D776C]">
            Last updated: {updatedAt}
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#3D3A34]">
            {children}
          </div>
        </div>
      </main>

      <footer className="mt-8 border-t border-[#DFD8CA]">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-[#7D776C] sm:flex-row sm:px-8">
          <p className="font-editorial text-sm text-[#4A463E]">CatalogToCSV</p>
          <nav className="flex flex-wrap items-center gap-4">
            <Link href="/terms" className="hover:text-[#1A1917]">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-[#1A1917]">
              Privacy Policy
            </Link>
            <Link href="/refund" className="hover:text-[#1A1917]">
              Refund Policy
            </Link>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-mono hover:text-[#1A1917]"
            >
              {CONTACT_EMAIL}
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
