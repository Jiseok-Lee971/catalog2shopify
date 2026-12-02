import Link from "next/link";
import CatalogConverter from "@/components/CatalogConverter";
import { CONTACT_EMAIL } from "@/components/LegalLayout";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Understated Editorial Masthead */}
      <header className="border-b border-[#DFD8CA] bg-[#F5F2EB]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-baseline gap-3">
            <span className="font-editorial text-xl font-bold tracking-tight text-[#1A1917]">
              CatalogToCSV
            </span>
            <span className="hidden font-mono text-[11px] text-[#7D776C] sm:inline">
              도매 PDF → Shopify CSV 작업대
            </span>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs text-[#4A463E]">
            <span className="hidden sm:inline">로그인 없음</span>
            <span className="rounded border border-[#D8D1C4] bg-[#FFFDF9] px-2.5 py-1 text-[#1E4D3B]">
              파일당 $5.99 · 구독 없음
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        {/* Asymmetric Editorial Hero */}
        <section className="mb-10 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-widest text-[#B8532A]">
              For Independent Shopify Merchants
            </p>
            <h1 className="font-editorial mt-3 text-3xl font-bold leading-[1.22] tracking-tight text-[#1A1917] sm:text-4xl lg:text-[42px]">
              도매상 PDF 단가표,
              <br />
              오늘도 엑셀에 옮겨 적으실 건가요?
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#4A463E]">
              시즌마다 거래처에서 날아오는 제각각의 PDF 카탈로그와 줄글 안내문.
              파일만 올려두면 옵션(Variants)을 묶고 마진율까지 계산해{" "}
              <strong className="font-semibold text-[#1A1917]">
                Shopify에 바로 올릴 수 있는 공식 CSV
              </strong>
              로 정리해 드립니다.
            </p>
          </div>

          {/* Concrete Before -> After Paper Snippet */}
          <div className="lg:col-span-5">
            <div className="rounded-lg border border-[#D8D1C4] bg-[#FAF7F0] p-4 font-mono text-[11px] leading-relaxed text-[#4A463E]">
              <div className="flex items-center justify-between border-b border-dashed border-[#DCD5C7] pb-2 text-[10px] uppercase tracking-wider text-[#7D776C]">
                <span>Before · 도매 PDF 원문</span>
                <span>→ After · Shopify CSV</span>
              </div>
              <p className="mt-2.5 text-[#6B665C]">
                “Merino Beanie — Forest Green (00912-GRN), Navy (00912-NVY).
                6-23pcs $14.25, 24+ $12.00. MSRP $34.”
              </p>
              <div className="mt-3 rounded border border-[#E2DBD0] bg-[#FFFDF9] p-2.5 text-[10.5px] text-[#1A1917]">
                <div className="flex justify-between text-[#1E4D3B]">
                  <span>merino-beanie · Color: Forest Green</span>
                  <span>$34.00 (draft)</span>
                </div>
                <div className="mt-1 flex justify-between text-[#6B665C]">
                  <span>↳ merino-beanie · Color: Navy</span>
                  <span>Cost $14.25</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Converter Workbench */}
        <CatalogConverter />

        {/* Human Maker's Note & Practical Checklist (Replaces generic 3-card AI grid) */}
        <section className="mt-16 border-t border-[#DFD8CA] pt-12">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#7D776C]">
                Maker&apos;s Note
              </p>
              <h2 className="font-editorial mt-2 text-2xl font-bold text-[#1A1917]">
                깔끔한 CSV 하나 만들려고
                <br />
                구독까지 하실 필요 없으니까요.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4A463E]">
                쇼피파이 스토어를 운영해 보면 새 거래처 상품을 등록하는 날은
                한 달에 한두 번뿐입니다. 그 작업을 위해 비싼 월정액 툴을
                구독하거나, 반대로 밤새 복사·붙여넣기를 하는 게 늘 아쉬워
                가볍게 쓸 수 있는 단건 작업대로 만들었습니다.
              </p>
            </div>

            <div className="md:col-span-7">
              <div className="divide-y divide-[#E2DBD0] rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] px-5">
                <div className="py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-sm font-semibold text-[#1A1917]">
                      옵션 행이 깨지지 않는 2단계 변환
                    </h3>
                    <span className="font-mono text-[11px] text-[#1E4D3B]">
                      Variants Grouping
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
                    AI에게 CSV를 바로 쓰게 하면 쉼표나 옵션 행이 쉽게 망가집니다.
                    먼저 상품·옵션 구조를 JSON으로 엄격하게 추출한 뒤, 코드로
                    Shopify 공식 17개 헤더에 맞춰 변환합니다.
                  </p>
                </div>

                <div className="py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-sm font-semibold text-[#1A1917]">
                      앞자리 0 보존 · 없는 정보는 지어내지 않음
                    </h3>
                    <span className="font-mono text-[11px] text-[#1E4D3B]">
                      Zero Hallucination
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
                    엑셀에서 흔히 날아가는 <span className="font-mono">00123</span>{" "}
                    형태의 SKU와 바코드를 문자열 그대로 지키고, 문서에 없는
                    바코드·무게·MSRP는 억지로 채우지 않고 빈칸으로 둡니다.
                  </p>
                </div>

                <div className="py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-sm font-semibold text-[#1A1917]">
                      바로 공개되지 않도록 기본값은 Draft
                    </h3>
                    <span className="font-mono text-[11px] text-[#1E4D3B]">
                      Safe Import
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
                    UTF-8 BOM 인코딩으로 엑셀과 Shopify 어디서 열어도 깨지지
                    않으며, 모든 상품은 <span className="font-mono">draft</span>{" "}
                    상태로 임포트되어 검수 후 안심하고 공개할 수 있습니다.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-14 border-t border-[#DFD8CA]">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-[#7D776C] sm:flex-row sm:px-8">
          <div className="flex items-center gap-3">
            <p className="font-editorial text-sm text-[#4A463E]">
              CatalogToCSV
            </p>
            <span className="hidden font-mono text-[11px] sm:inline">
              · Shopify Official CSV Spec · UTF-8 BOM
            </span>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/terms" className="hover:text-[#1A1917]">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-[#1A1917]">
              Privacy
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
