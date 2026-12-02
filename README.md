# Catalog2Shopify (MVP)

로그인 없이 도매상 PDF 카탈로그·단가표를 업로드하면, AI가 상품과 옵션(Variants)을 추출해 **Shopify 최신 공식 CSV(17컬럼, UTF-8 BOM)**로 변환해 주는 마이크로 SaaS입니다.

## 주요 기능
- **2단계 파이프라인:** Zod 스키마 기반 Structured Outputs 추출 → 코드 기반 Shopify 공식 CSV 변환
- **10페이지 분할 병렬 처리:** `pdf-lib`로 대형 PDF(20~40페이지+)를 10페이지 단위로 나눠 병렬 추출 (경계 상품 자동 병합)
- **무료 미리보기 (`preview`):** 상위 5개 상품 즉시 테이블 미리보기 + 마진 배수 실시간 반영
- **전체 CSV 다운로드 (`full`):** UTF-8 BOM, RFC 4180 이스케이프, SKU/바코드 앞자리 `0` 보존, 기본 상태 `draft`

## 환경변수 설정
`.env.local` 파일(또는 Vercel Environment Variables)에 아래 값을 설정합니다.

```env
GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here
# 선택: 기본값 gemini-3.5-flash-lite
# GEMINI_MODEL=gemini-3.5-flash-lite
```

## 로컬 실행
```bash
npm install
npm run dev
```

## 테스트 & 빌드
```bash
npm run test:csv
npx tsc --noEmit
npm run build
```
