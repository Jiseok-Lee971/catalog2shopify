import type { Metadata } from "next";
import { AnalyticsChoice } from "@/components/AnalyticsConsent";
import LegalLayout, { CONTACT_EMAIL } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Privacy Policy — CatalogToCSV",
  alternates: { canonical: "/privacy" },
};

const H2 = "text-[17px] font-semibold tracking-[-0.01em] text-[#16181A]";

export default function PrivacyPage() {
  return (
    <LegalLayout
      eyebrow="Legal"
      title="Privacy Policy"
      updatedAt="2026-12-04"
    >
      <section className="space-y-2">
        <h2 className={H2}>1. No Account Required</h2>
        <p>
          CatalogToCSV does not require user registration or login. We do not
          collect or maintain personal account profiles on our servers.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className={H2}>2. Uploaded PDF Files</h2>
        <p>
          PDF files uploaded for preview or full CSV conversion are processed
          in memory to extract structured product data and are{" "}
          <strong>not stored</strong> on CatalogToCSV servers after your
          request completes.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className={H2}>3. What We Keep</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Payment receipt details:</strong> When you start a
            checkout, the PDF&apos;s file name, a SHA-256 fingerprint of the
            file, and fingerprints of the page groups it is split into are
            attached to your Polar checkout. They tie the payment to that one
            PDF and let us find your order for support or refunds. They do not
            contain the file&apos;s contents.
          </li>
          <li>
            <strong>Data saved in your browser:</strong> After you unlock a
            file, the extracted product data, your edits, and your pricing
            settings are saved in your browser&apos;s local storage so a
            refresh does not lose your work. This stays on your device. You can
            remove it with &quot;Clear saved session&quot; in the editor or by
            clearing this site&apos;s data in your browser.
          </li>
          <li>
            <strong>IP addresses for abuse limits:</strong> Your IP address is
            used to limit how many previews and extraction requests can be made
            in a short period. These counters expire within 24 hours.
          </li>
          <li>
            <strong>Your analytics choice:</strong> If you accept, decline,
            or switch Google Analytics off, that choice is saved in your
            browser&apos;s local storage.
          </li>
          <li>
            <strong>Usage totals:</strong> We may keep daily totals of events,
            such as the number of previews run, for up to 90 days. They contain
            no IP addresses or file data.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className={H2}>4. Third-Party Processors</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Google Gemini API:</strong> Uploaded PDF pages are
            transmitted securely over HTTPS to Google&apos;s Gemini API solely
            to perform structured product extraction.
          </li>
          <li>
            <strong>Polar:</strong> Handles checkout, billing details, receipt
            emails, and global tax compliance as our Merchant of Record. Polar
            collects the email address and payment details you enter at
            checkout. We do not see or store your payment card numbers.
          </li>
          <li>
            <strong>Vercel:</strong> Hosts the web application and serverless
            API infrastructure, and provides Vercel Web Analytics: cookie-free
            statistics such as pages visited, referrer, country, device type,
            and usage events like preview and checkout steps.
          </li>
          <li>
            <strong>Google Analytics:</strong> Measures how the site is used.
            See section 5.
          </li>
        </ul>
      </section>

      <section id="analytics" className="space-y-2">
        <h2 className={H2}>5. Analytics and Cookies</h2>
        <p>
          We use Google Analytics 4. It sets cookies (<code>_ga</code> and{" "}
          <code>_ga_*</code>, lasting up to two years) and sends Google
          information about your visit: pages viewed, referrer, approximate
          location, device and browser, and usage events such as preview and
          checkout steps. Events can include counts, file size, and for a
          purchase the amount and checkout ID. They never include your
          file&apos;s contents or name. Google explains its handling of this
          data in its{" "}
          <a
            href="https://policies.google.com/technologies/partner-sites"
            className="text-[#17483A] underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            partner sites notice
          </a>
          .
        </p>
        <p>
          If your device is set to a European time zone, Google Analytics is not
          loaded unless you accept it. Elsewhere it is on until you turn it off.
          You can change this here at any time.
        </p>
        <AnalyticsChoice />
      </section>

      <section className="space-y-2">
        <h2 className={H2}>6. Contact</h2>
        <p>
          If you have any privacy questions or data inquiries, please email{" "}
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
