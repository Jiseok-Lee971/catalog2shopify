import type { Metadata } from "next";
import LegalLayout, { CONTACT_EMAIL } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Refund Policy — CatalogToCSV",
};

export default function RefundPage() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Refund Policy"
      updatedAt="2026-12-02"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          1. Try Before You Pay
        </h2>
        <p>
          Every user can preview the first 5 extracted products and variants
          from their own PDF catalog for free before deciding to purchase the
          full CSV export ($5.99 one-time).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          2. 14-Day Refund Guarantee
        </h2>
        <p>
          If your full CSV download fails due to a technical error, produces a
          corrupted file, or fails to accurately extract your catalog, you are
          eligible for a <strong>full 100% refund within 14 days</strong> of
          purchase.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          3. How to Request a Refund
        </h2>
        <p>
          Simply email{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-mono text-[#1E4D3B] underline"
          >
            {CONTACT_EMAIL}
          </a>{" "}
          with your Lemon Squeezy order receipt number and a brief note about
          the issue. Refunds are typically processed within 2 business days back
          to your original payment method.
        </p>
      </section>
    </LegalLayout>
  );
}
