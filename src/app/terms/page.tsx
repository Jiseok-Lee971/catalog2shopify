import type { Metadata } from "next";
import LegalLayout, { CONTACT_EMAIL } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Terms of Service (이용약관) — CatalogToCSV",
};

export default function TermsPage() {
  return (
    <LegalLayout
      eyebrow="Terms of Service"
      title="이용약관 (Terms of Service)"
      updatedAt="2026-12-02"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          1. Service Overview (서비스 개요)
        </h2>
        <p>
          CatalogToCSV (https://www.catalogtocsv.com) provides a web-based tool
          that extracts product and variant data from user-uploaded wholesale
          PDF catalogs and converts it into Shopify-compatible CSV files.
        </p>
        <p className="text-[#6B665C]">
          CatalogToCSV는 사용자가 업로드한 도매상 PDF 카탈로그·단가표에서 상품과
          옵션 정보를 추출해 Shopify 호환 CSV 파일로 변환해 주는 웹 서비스입니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          2. Pricing &amp; Payments (결제 및 요금)
        </h2>
        <p>
          Preview extraction of the first 5 products is provided free of charge.
          Full catalog CSV export is billed as a one-time payment of{" "}
          <strong>$5.99 USD per file</strong> with no recurring subscription.
          All payments are securely processed by{" "}
          <strong>Lemon Squeezy</strong> as our Merchant of Record.
        </p>
        <p className="text-[#6B665C]">
          상위 5개 상품 미리보기는 무료로 제공되며, 전체 카탈로그 CSV 변환은
          구독 없이 파일당 $5.99 단건 결제로 제공됩니다. 모든 결제는 Merchant of
          Record인 Lemon Squeezy를 통해 안전하게 처리됩니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          3. User Responsibility &amp; Data Accuracy (사용자 검수 책임)
        </h2>
        <p>
          Because wholesale PDF layouts vary, AI-extracted CSV files are
          exported with product status set to <code>draft</code> by default. You
          are responsible for reviewing prices, SKUs, barcodes, and descriptions
          before publishing products live to your store.
        </p>
        <p className="text-[#6B665C]">
          도매 PDF 형식의 다양성으로 인해 추출된 CSV는 기본적으로{" "}
          <code>draft</code>(임시 저장) 상태로 생성됩니다. 스토어에 공개하기 전
          가격·SKU·바코드 등을 최종 검수할 책임은 사용자에게 있습니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          4. Acceptable Use &amp; Ownership (권리 및 금지 사항)
        </h2>
        <p>
          You retain full ownership of the PDFs you upload and the CSV files
          generated. You must only upload catalogs that you have the right to
          use. CatalogToCSV is an independent tool and is not affiliated with or
          endorsed by Shopify Inc.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#1A1917]">
          5. Contact (문의)
        </h2>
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
