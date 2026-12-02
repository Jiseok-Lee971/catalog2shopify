import type { Metadata } from "next";
import LegalLayout, { CONTACT_EMAIL } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Refund Policy (환불정책) — CatalogToCSV",
};

export default function RefundPage() {
  return (
    <LegalLayout
      eyebrow="Refund Policy"
      title="환불정책 (Refund Policy)"
      updatedAt="2026-12-02"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          1. Try Before You Pay (결제 전 무료 미리보기)
        </h2>
        <p>
          Every user can preview the first 5 extracted products and variants
          from their own PDF catalog for free before deciding to purchase the
          full CSV export ($5.99 one-time).
        </p>
        <p className="text-[#6B665C]">
          모든 사용자는 결제 전 본인의 PDF 파일로 상위 5개 상품의 추출 품질을
          무료로 미리 확인할 수 있습니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          2. 14-Day Refund Guarantee (14일 환불 보장)
        </h2>
        <p>
          If your full CSV download fails due to a technical error, produces a
          corrupted file, or fails to accurately extract your catalog, you are
          eligible for a <strong>full 100% refund within 14 days</strong> of
          purchase.
        </p>
        <p className="text-[#6B665C]">
          기술적 오류로 CSV 다운로드가 실패하거나, 파일이 손상되었거나, 카탈로그
          추출 결과가 심각하게 누락된 경우 결제일로부터{" "}
          <strong>14일 이내 100% 전액 환불</strong>해 드립니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          3. How to Request a Refund (환불 신청 방법)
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
