import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Noto_Serif_KR } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoSerifKr = Noto_Serif_KR({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif-kr",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Catalog2Shopify — 도매상 PDF 카탈로그를 Shopify CSV로",
  description:
    "야근하며 도매상 PDF 단가표를 엑셀에 옮겨 적지 마세요. PDF를 올리면 상품과 옵션(Variants)을 정리해 Shopify 공식 CSV로 바로 변환해 드립니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${inter.variable} ${notoSerifKr.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#F5F2EB] text-[#1A1917] antialiased selection:bg-[#1E4D3B]/15 selection:text-[#1E4D3B]">
        {children}
      </body>
    </html>
  );
}
