import type { Metadata } from "next";
import LegalLayout, { CONTACT_EMAIL } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Terms of Service — CatalogToCSV",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Terms of Service"
      updatedAt="2026-12-03"
    >
      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#16181A]">
          1. Service Overview
        </h2>
        <p>
          CatalogToCSV (https://www.catalogtocsv.com) provides a web-based tool
          that extracts product and variant data from user-uploaded wholesale
          PDF catalogs and converts it into Shopify- and WooCommerce-compatible
          CSV files.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#16181A]">
          2. Pricing &amp; Payments
        </h2>
        <p>
          Preview extraction of up to 5 products is provided free of charge.
          Full catalog CSV export is billed as a one-time payment of{" "}
          <strong>$5.99 USD per file</strong> with no recurring subscription.
          All payments are securely processed by{" "}
          <strong>Polar</strong> as our Merchant of Record.
        </p>
        <p>
          Each payment unlocks one specific PDF file. The unlocked catalog
          stays available in the browser where you paid. To restore it on
          another device, re-upload the same PDF with your recovery ID (the
          checkout ID) within 24 hours of payment.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#16181A]">
          3. User Responsibility &amp; Data Accuracy
        </h2>
        <p>
          Because wholesale PDF layouts vary, AI-extracted CSV files are
          exported with product status set to <code>draft</code> by default. You
          are responsible for reviewing prices, SKUs, barcodes, and descriptions
          before publishing products live to your store.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#16181A]">
          4. Acceptable Use &amp; Ownership
        </h2>
        <p>
          You retain full ownership of the PDFs you upload and the CSV files
          generated. You must only upload catalogs that you have the right to
          use. CatalogToCSV is an independent tool and is not affiliated with or
          endorsed by Shopify Inc., WooCommerce, or Automattic Inc.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#16181A]">5. Contact</h2>
        <p>
          Questions regarding these Terms may be sent to{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-mono text-[#17483A] underline"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </LegalLayout>
  );
}
