import type { Metadata } from "next";
import LegalLayout, { CONTACT_EMAIL } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Terms of Service — CatalogToCSV",
};

export default function TermsPage() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Terms of Service"
      updatedAt="2026-12-02"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          1. Service Overview
        </h2>
        <p>
          CatalogToCSV (https://www.catalogtocsv.com) provides a web-based tool
          that extracts product and variant data from user-uploaded wholesale
          PDF catalogs and converts it into Shopify-compatible CSV files.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          2. Pricing &amp; Payments
        </h2>
        <p>
          Preview extraction of the first 5 products is provided free of charge.
          Full catalog CSV export is billed as a one-time payment of{" "}
          <strong>$5.99 USD per file</strong> with no recurring subscription.
          All payments are securely processed by{" "}
          <strong>Lemon Squeezy</strong> as our Merchant of Record.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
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
        <h2 className="text-base font-semibold text-[#1A1917]">
          4. Acceptable Use &amp; Ownership
        </h2>
        <p>
          You retain full ownership of the PDFs you upload and the CSV files
          generated. You must only upload catalogs that you have the right to
          use. CatalogToCSV is an independent tool and is not affiliated with or
          endorsed by Shopify Inc.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">5. Contact</h2>
        <p>
          Questions regarding these Terms may be sent to{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-mono text-[#1E4D3B] underline"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </LegalLayout>
  );
}
