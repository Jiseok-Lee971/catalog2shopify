import type { Metadata } from "next";
import LegalLayout, { CONTACT_EMAIL } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Privacy Policy — CatalogToCSV",
};

export default function PrivacyPage() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Privacy Policy"
      updatedAt="2026-12-02"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          1. No Account Required
        </h2>
        <p>
          CatalogToCSV does not require user registration or login. We do not
          collect or maintain personal account profiles on our servers.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          2. Uploaded PDF Files
        </h2>
        <p>
          PDF files uploaded for preview or full CSV conversion are processed
          strictly in volatile memory to extract structured product data and are{" "}
          <strong>not permanently stored</strong> on CatalogToCSV servers after
          your request completes.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          3. Third-Party Processors
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Google Gemini API:</strong> Uploaded PDF pages are
            transmitted securely over HTTPS to Google&apos;s Gemini API solely
            to perform structured product extraction.
          </li>
          <li>
            <strong>Lemon Squeezy:</strong> Handles checkout, billing details,
            and global tax compliance as our Merchant of Record. We do not see
            or store your payment card numbers.
          </li>
          <li>
            <strong>Vercel:</strong> Hosts the web application and serverless
            API infrastructure.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">4. Contact</h2>
        <p>
          If you have any privacy questions or data inquiries, please email{" "}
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
