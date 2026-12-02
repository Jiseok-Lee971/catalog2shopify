import type { Metadata } from "next";
import LegalLayout, { CONTACT_EMAIL } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Privacy Policy (개인정보처리방침) — CatalogToCSV",
};

export default function PrivacyPage() {
  return (
    <LegalLayout
      eyebrow="Privacy Policy"
      title="개인정보처리방침 (Privacy Policy)"
      updatedAt="2026-12-02"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          1. No Account Required (회원가입 및 개인정보 최소화)
        </h2>
        <p>
          CatalogToCSV does not require user registration or login. We do not
          collect personal account profiles on our servers.
        </p>
        <p className="text-[#6B665C]">
          CatalogToCSV는 별도의 회원가입이나 로그인을 요구하지 않으며, 자체
          서버에 사용자 계정 정보를 저장하지 않습니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          2. Uploaded PDF Files (업로드된 PDF 파일 처리)
        </h2>
        <p>
          PDF files uploaded for preview or full CSV conversion are processed
          strictly in volatile memory to extract structured product data and are{" "}
          <strong>not permanently stored</strong> on CatalogToCSV servers after
          the request completes.
        </p>
        <p className="text-[#6B665C]">
          업로드된 PDF 파일은 변환 요청 처리 중 메모리에서만 일시적으로 사용되며,
          응답이 완료된 후 CatalogToCSV 서버에 영구 저장되지 않습니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          3. Third-Party Processors (외부 연동 서비스)
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Google Gemini API:</strong> Uploaded PDF pages are
            transmitted securely over HTTPS to Google&apos;s Gemini API solely
            to perform structured product extraction.
          </li>
          <li>
            <strong>Lemon Squeezy:</strong> Handles checkout, billing details,
            and tax compliance as our Merchant of Record. We do not see or store
            your credit card numbers.
          </li>
          <li>
            <strong>Vercel:</strong> Hosts the web application and serverless
            API infrastructure.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          4. Contact (개인정보 문의)
        </h2>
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
