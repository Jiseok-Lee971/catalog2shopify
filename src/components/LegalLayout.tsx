import type { ReactNode } from "react";
import { CONTAINER, SiteFooter, SiteHeader } from "@/components/SiteChrome";

export { CONTACT_EMAIL } from "@/lib/site";

interface LegalLayoutProps {
  eyebrow: string;
  title: string;
  updatedAt: string;
  children: ReactNode;
}

export default function LegalLayout({
  eyebrow,
  title,
  updatedAt,
  children,
}: LegalLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#16181A]">
      <SiteHeader showConvertLink />

      <main className={`${CONTAINER} flex-1 py-12 sm:py-16`}>
        <article className="mx-auto max-w-[760px]">
          <p className="text-[14px] font-semibold text-[#17483A]">{eyebrow}</p>
          <h1 className="font-display mt-2 text-[34px] font-normal leading-[1.15] tracking-[-0.012em] sm:text-[40px]">
            {title}
          </h1>
          <p className="mt-3 text-[13.5px] text-[#5F6468]">
            Last updated: {updatedAt}
          </p>

          <div className="mt-10 space-y-7 border-t border-[#E6E6E1] pt-8 text-[15px] leading-[1.7] text-[#3D4246]">
            {children}
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
