"use client";

import React, { useCallback, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { ProductData, VariantData } from "@/lib/schema";

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4MB
const MARKUP_PRESETS = [1.5, 2.0, 2.5, 3.0];

interface CatalogConverterProps {
  isPaymentLive?: boolean;
}

interface PreviewResponse {
  currency: string;
  products: ProductData[];
  markupMultiplier: number;
  fileName: string;
  stats: {
    productCount: number;
    variantCount: number;
    totalDetected?: number;
    lockedCount?: number;
    hasMoreBeyondSample?: boolean;
  };
}

interface DownloadSummary {
  fileName: string;
  productCount: string | null;
  variantCount: string | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatPrice(
  value: number | null | undefined,
  currency: string
): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  const upper = (currency || "USD").toUpperCase();
  const isZeroDecimal = upper === "KRW" || upper === "JPY";
  try {
    return new Intl.NumberFormat(upper === "KRW" ? "ko-KR" : "en-US", {
      style: "currency",
      currency: upper,
      minimumFractionDigits: isZeroDecimal ? 0 : 2,
      maximumFractionDigits: isZeroDecimal ? 0 : 2,
    }).format(value);
  } catch {
    return isZeroDecimal
      ? `${upper} ${Math.round(value).toLocaleString()}`
      : `${upper} ${value.toFixed(2)}`;
  }
}

function getComputedRetail(
  variant: VariantData,
  markup: number
): { price: number | null; isMsrp: boolean } {
  if (typeof variant.msrpPrice === "number" && Number.isFinite(variant.msrpPrice)) {
    return { price: variant.msrpPrice, isMsrp: true };
  }
  if (
    typeof variant.wholesalePrice === "number" &&
    Number.isFinite(variant.wholesalePrice)
  ) {
    return { price: variant.wholesalePrice * markup, isMsrp: false };
  }
  return { price: null, isMsrp: false };
}

function MerinoBeanieIllustration() {
  return (
    <svg
      viewBox="0 0 180 155"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-auto w-full drop-shadow-[0_10px_12px_rgba(25,24,21,0.22)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="beanieCrown" x1="25" y1="18" x2="155" y2="115" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B593F" />
          <stop offset="48%" stopColor="#2A4430" />
          <stop offset="100%" stopColor="#1B3021" />
        </linearGradient>
        <linearGradient id="beanieCuff" x1="20" y1="92" x2="160" y2="145" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#35523A" />
          <stop offset="55%" stopColor="#263F2C" />
          <stop offset="100%" stopColor="#182B1E" />
        </linearGradient>
      </defs>

      {/* Soft paper contact shadow */}
      <ellipse cx="90" cy="143" rx="68" ry="8" fill="#191815" fillOpacity="0.14" />

      {/* Main Crown */}
      <path
        d="M27 104C27 52 52 18 90 18C128 18 153 52 153 104H27Z"
        fill="url(#beanieCrown)"
      />

      {/* Crown Ribbing Lines */}
      <path d="M90 18V100" stroke="#16261A" strokeWidth="2.4" strokeOpacity="0.55" />
      <path d="M77 20C74 48 72 74 71 100" stroke="#16261A" strokeWidth="2.2" strokeOpacity="0.5" />
      <path d="M103 20C106 48 108 74 109 100" stroke="#16261A" strokeWidth="2.2" strokeOpacity="0.5" />
      <path d="M64 25C58 51 55 76 54 100" stroke="#16261A" strokeWidth="2.1" strokeOpacity="0.48" />
      <path d="M116 25C122 51 125 76 126 100" stroke="#16261A" strokeWidth="2.1" strokeOpacity="0.48" />
      <path d="M51 35C44 58 40 79 39 100" stroke="#16261A" strokeWidth="2" strokeOpacity="0.45" />
      <path d="M129 35C136 58 140 79 141 100" stroke="#16261A" strokeWidth="2" strokeOpacity="0.45" />

      {/* Subtle Knit Highlights */}
      <path d="M83 22C81 48 80 73 79 98" stroke="#5E8062" strokeWidth="1.2" strokeOpacity="0.32" />
      <path d="M96 22C98 48 99 73 100 98" stroke="#5E8062" strokeWidth="1.2" strokeOpacity="0.32" />
      <path d="M70 26C65 51 62 75 61 98" stroke="#5E8062" strokeWidth="1.1" strokeOpacity="0.28" />
      <path d="M110 26C115 51 118 75 119 98" stroke="#5E8062" strokeWidth="1.1" strokeOpacity="0.28" />

      {/* Folded Cuff */}
      <rect
        x="17"
        y="94"
        width="146"
        height="46"
        rx="12"
        fill="url(#beanieCuff)"
      />
      {/* Top cuff edge highlight */}
      <path
        d="M28 96H152"
        stroke="#628466"
        strokeWidth="1.4"
        strokeOpacity="0.38"
        strokeLinecap="round"
      />

      {/* Cuff Vertical Ribbing */}
      {[31, 44, 57, 70, 83, 96, 109, 122, 135, 148].map((x) => (
        <g key={x}>
          <line
            x1={x}
            y1="96"
            x2={x}
            y2="138"
            stroke="#132117"
            strokeWidth="2.4"
            strokeOpacity="0.58"
          />
          <line
            x1={x + 4}
            y1="97"
            x2={x + 4}
            y2="137"
            stroke="#597B5D"
            strokeWidth="1.1"
            strokeOpacity="0.26"
          />
        </g>
      ))}
    </svg>
  );
}

function ExamplePaperCollage() {
  return (
    <div className="relative mx-auto w-full max-w-[490px] pt-2 pb-10 sm:pb-16">
      {/* Back Card: Tilted Aged Supplier PDF Sheet */}
      <div className="relative -rotate-[3deg] rounded-[3px] border border-[#DDD3C0] bg-gradient-to-br from-[#F4ECDC] via-[#EEE5D3] to-[#E6DBC6] p-5 shadow-[0_14px_30px_-14px_rgba(25,24,21,0.28)] sm:p-6">
        {/* Folded Top-Right Dog-Ear Corner */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-7 w-7 bg-gradient-to-bl from-[#F7F3EA] via-[#F7F3EA] to-transparent"
          style={{
            clipPath: "polygon(0 0, 100% 0, 100% 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-7 w-7 bg-gradient-to-tr from-[#D5C9B2] to-[#F2E9D8] shadow-[-2px_2px_4px_rgba(25,24,21,0.12)]"
          style={{
            clipPath: "polygon(0 0, 0 100%, 100% 100%)",
          }}
        />

        {/* Subtle Printer Crop Marks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 left-3 font-mono text-[11px] text-[#9C9280]/70"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 left-3 font-mono text-[11px] text-[#9C9280]/70"
        >
          +
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-9 top-2.5 font-mono text-[11px] text-[#9C9280]/70"
        >
          +
        </span>

        {/* Supplier PDF Header */}
        <div className="pl-2 pr-5">
          <p className="font-editorial text-[13px] italic text-[#3F3A32]">
            Example supplier PDF
          </p>
          <div className="mt-1 h-[1px] w-full bg-[#9D3B36]/45" />

          <h3 className="font-editorial mt-3 text-[23px] font-bold tracking-[0.06em] text-[#7E2B27] sm:text-[26px]">
            MERINO BEANIE
          </h3>

          <div className="mt-3 grid grid-cols-12 items-center gap-3 pb-10 sm:pb-12">
            {/* Beanie Illustration */}
            <div className="col-span-5">
              <MerinoBeanieIllustration />
            </div>

            {/* Scattered Supplier Spec Lines */}
            <div className="col-span-7 space-y-2 text-[13px] text-[#26231F]">
              <div className="flex items-baseline justify-between border-b border-[#C6BBA6] pb-1">
                <span className="font-editorial text-[14px]">Forest</span>
                <span className="font-mono text-[12px] tracking-tight">
                  00912-FOR
                </span>
              </div>
              <div className="flex items-baseline justify-between border-b border-[#C6BBA6] pb-1">
                <span className="font-editorial text-[14px]">Navy</span>
                <span className="font-mono text-[12px] tracking-tight">
                  00912-NVY
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 pt-2 text-[12.5px]">
                <span>
                  <span className="font-editorial italic text-[#5B5449]">
                    Unit cost
                  </span>{" "}
                  <span className="font-mono font-semibold text-[#191815]">
                    $14.25
                  </span>
                </span>
                <span>
                  <span className="font-editorial italic text-[#5B5449]">
                    MSRP
                  </span>{" "}
                  <span className="font-mono font-semibold text-[#191815]">
                    $34.00
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Front Card: Crisp White Overlapping CSV Preview */}
      <div className="relative z-10 -mt-14 ml-auto w-[92%] rounded-[4px] border border-[#DDD6C7] bg-[#FFFDF9] p-4 shadow-[0_16px_36px_-14px_rgba(25,24,21,0.22)] sm:-mt-16 sm:w-[88%] sm:p-5">
        <p className="font-editorial text-[19px] font-bold text-[#1A4735]">
          Example CSV preview
        </p>

        <div className="mt-3 overflow-hidden">
          <table className="w-full border-collapse text-left text-[12.5px] tabular-nums">
            <thead>
              <tr className="border-y border-[#DCD5C7] bg-[#EFECE3] font-sans text-[11.5px] font-semibold text-[#2A2824]">
                <th className="px-2.5 py-1.5">Color</th>
                <th className="px-2.5 py-1.5">SKU</th>
                <th className="px-2.5 py-1.5 text-right">Cost</th>
                <th className="px-2.5 py-1.5 text-right">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E1D4] text-[#191815]">
              <tr>
                <td className="px-2.5 py-2 font-editorial text-[13.5px]">
                  Forest
                </td>
                <td className="px-2.5 py-2 font-mono text-[11.5px]">
                  00912-FOR
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-[12px]">
                  $14.25
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-[12px] font-medium">
                  $34.00
                </td>
              </tr>
              <tr>
                <td className="px-2.5 py-2 font-editorial text-[13.5px]">
                  Navy
                </td>
                <td className="px-2.5 py-2 font-mono text-[11.5px]">
                  00912-NVY
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-[12px]">
                  $14.25
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-[12px] font-medium">
                  $34.00
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-2.5 flex items-center justify-between border-t border-[#E7E1D4] pt-2 font-editorial text-[13px] italic">
          <span className="text-[#2A2824]">Merino Beanie</span>
          <span className="text-[#7D776C]">Draft</span>
        </div>
      </div>
    </div>
  );
}

export default function CatalogConverter({
  isPaymentLive = false,
}: CatalogConverterProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [markupMultiplier, setMarkupMultiplier] = useState<number>(2.0);
  const [customMarkupInput, setCustomMarkupInput] = useState<string>("2.0");
  const [showMarkupControls, setShowMarkupControls] = useState(false);

  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [bypassPaymentForTest, setBypassPaymentForTest] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isOpeningCheckout, setIsOpeningCheckout] = useState(false);
  const [isDownloadingFull, setIsDownloadingFull] = useState(false);
  const [downloadSummary, setDownloadSummary] = useState<DownloadSummary | null>(
    null
  );

  const runPreviewExtraction = useCallback(
    async (file: File, markup: number) => {
      setErrorMessage(null);
      setDownloadSummary(null);
      setIsLoadingPreview(true);
      setPreviewData(null);

      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("mode", "preview");
        formData.append("markupMultiplier", String(markup));

        const res = await fetch("/api/parse-pdf", {
          method: "POST",
          body: formData,
        });

        const payload = await res.json();

        if (!res.ok) {
          const detailText = payload?.details ? ` (${payload.details})` : "";
          throw new Error(
            (payload?.error ||
              "Something went wrong while extracting the preview. Please try again.") +
              detailText
          );
        }

        setPreviewData(payload as PreviewResponse);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "An unexpected error occurred."
        );
      } finally {
        setIsLoadingPreview(false);
      }
    },
    []
  );

  const handleFileSelection = useCallback(
    (file: File | null) => {
      if (!file) return;
      setErrorMessage(null);
      setDownloadSummary(null);

      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        setErrorMessage("Only PDF files (.pdf) are supported.");
        return;
      }

      if (file.size === 0) {
        setErrorMessage(
          "This file appears to be empty. Please upload a valid PDF catalog."
        );
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setErrorMessage(
          `File size (${formatFileSize(
            file.size
          )}) exceeds the 4MB limit. Please compress or split your PDF and try again.`
        );
        return;
      }

      setSelectedFile(file);
      track("preview_started", { sizeKb: Math.round(file.size / 1024) });
      void runPreviewExtraction(file, markupMultiplier);
    },
    [markupMultiplier, runPreviewExtraction]
  );

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileSelection(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handlePresetClick = (preset: number) => {
    setMarkupMultiplier(preset);
    setCustomMarkupInput(preset.toFixed(1));
  };

  const handleCustomMarkupChange = (value: string) => {
    setCustomMarkupInput(value);
    const num = Number(value);
    if (Number.isFinite(num) && num > 0 && num <= 100) {
      setMarkupMultiplier(num);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setErrorMessage(null);
    setDownloadSummary(null);
    setIsCheckoutModalOpen(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const triggerFullCsvDownload = useCallback(
    async (checkoutId?: string) => {
      if (!selectedFile) return;

      setIsDownloadingFull(true);
      setErrorMessage(null);

      try {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("mode", "full");
        formData.append("markupMultiplier", String(markupMultiplier));
        if (checkoutId) {
          formData.append("checkoutId", checkoutId);
        }

        const res = await fetch("/api/parse-pdf", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          let errorText = "Failed to convert the full catalog to CSV.";
          try {
            const json = await res.json();
            if (json?.error) errorText = json.error;
          } catch {
            // ignore JSON parse failure
          }
          throw new Error(errorText);
        }

        const blob = await res.blob();
        const disposition = res.headers.get("Content-Disposition") || "";
        const match = disposition.match(/filename="([^"]+)"/);
        const downloadFileName =
          match?.[1] ||
          `${selectedFile.name.replace(/\.pdf$/i, "")}-shopify.csv`;

        const productCount = res.headers.get("X-Product-Count");
        const variantCount = res.headers.get("X-Variant-Count");

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = downloadFileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);

        setIsCheckoutModalOpen(false);
        track("csv_downloaded", {
          products: Number(productCount || 0),
          variants: Number(variantCount || 0),
        });
        setDownloadSummary({
          fileName: downloadFileName,
          productCount,
          variantCount,
        });
      } catch (err) {
        setIsCheckoutModalOpen(false);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "An error occurred while downloading the CSV."
        );
      } finally {
        setIsDownloadingFull(false);
      }
    },
    [markupMultiplier, selectedFile]
  );

  const handleDownloadCtaClick = async () => {
    if (!selectedFile) return;

    if (!isPaymentLive && bypassPaymentForTest) {
      void triggerFullCsvDownload();
      return;
    }

    if (!isPaymentLive) {
      setIsCheckoutModalOpen(true);
      return;
    }

    setIsOpeningCheckout(true);
    setErrorMessage(null);
    track("checkout_opened");

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: selectedFile.name }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "Could not open checkout.");
      }

      if (data.mockMode || !data.checkoutUrl || !data.checkoutId) {
        setIsCheckoutModalOpen(true);
        return;
      }

      const { PolarEmbedCheckout } = await import("@polar-sh/checkout/embed");
      const checkout = await PolarEmbedCheckout.create(data.checkoutUrl, {
        theme: "light",
      });

      let triggered = false;
      checkout.addEventListener("success", () => {
        if (triggered) return;
        triggered = true;
        checkout.close();
        void triggerFullCsvDownload(String(data.checkoutId));
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not initialize Polar checkout."
      );
    } finally {
      setIsOpeningCheckout(false);
    }
  };

  const currency = previewData?.currency || "USD";

  return (
    <div className="space-y-10">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          handleFileSelection(file);
        }}
      />

      {/* Editorial 2-Column Hero */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Headline + Direct Dropzone + Pricing */}
        <div className="lg:col-span-6">
          <h1 className="font-editorial text-[40px] font-bold leading-[1.08] tracking-[-0.02em] text-[#191815] sm:text-[52px]">
            Turn wholesale PDFs into Shopify-ready CSVs.
          </h1>

          <p className="font-editorial mt-5 max-w-[440px] text-[18px] leading-[1.5] text-[#2F2D28]">
            Group variants, keep SKUs intact, and preview up to 30% of your
            catalog free.
          </p>

          {/* Dashed Dropzone Box */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => !isLoadingPreview && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (!isLoadingPreview) fileInputRef.current?.click();
              }
            }}
            className={`mt-7 flex cursor-pointer flex-col items-center justify-center rounded-xl border-[1.5px] border-dashed px-6 py-7 text-center transition ${
              isDragging
                ? "border-[#1A4735] bg-[#1A4735]/6"
                : "border-[#B8AFA0] bg-[#FAF6ED]/70 hover:border-[#1A4735] hover:bg-[#FBF8F0]"
            } ${isLoadingPreview ? "pointer-events-none opacity-75" : ""}`}
          >
            {selectedFile ? (
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-2 rounded-md border border-[#D8D1C4] bg-[#FFFDF9] px-3.5 py-2 shadow-2xs">
                  <FileText className="h-4 w-4 text-[#1A4735]" />
                  <span className="max-w-[240px] truncate font-mono text-xs font-semibold text-[#191815]">
                    {selectedFile.name}
                  </span>
                  <span className="font-mono text-[11px] text-[#6B665C]">
                    ({formatFileSize(selectedFile.size)})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void runPreviewExtraction(selectedFile, markupMultiplier);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1A4735] px-4 py-2 font-editorial text-sm font-medium text-[#FFFDF9] transition hover:bg-[#143729]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Re-run preview
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReset();
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-[#D7D0C1] bg-[#FFFDF9] px-3 py-2 text-xs font-medium text-[#5A554C] transition hover:text-[#191815]"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span className="inline-flex items-center justify-center rounded-lg bg-[#1A4735] px-9 py-3 font-editorial text-[19px] font-medium text-[#FFFDF9] shadow-[0_2px_6px_rgba(26,71,53,0.22)] transition hover:bg-[#143729]">
                  Choose a PDF
                </span>
                <p className="mt-3 text-[13px] text-[#4A463E]">
                  or drop it here · PDF up to 4 MB
                </p>
              </>
            )}
          </div>

          {/* Pricing Line + Discreet Markup Toggle */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="font-editorial text-[17px] text-[#2A2824]">
              Full CSV{" "}
              <span className="font-sans text-[19px] font-bold text-[#1A4735]">
                $5.99
              </span>{" "}
              per file · No subscription
            </p>

            <button
              type="button"
              onClick={() => setShowMarkupControls((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D0C1] bg-[#FFFDF9] px-2.5 py-1 font-mono text-[11px] text-[#4A463E] transition hover:border-[#1A4735] hover:text-[#1A4735]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              Markup: {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}x
            </button>
          </div>

          {/* Collapsible Retail Markup Controls */}
          {showMarkupControls && (
            <div className="mt-3 rounded-lg border border-[#DCD5C7] bg-[#FFFDF9] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#5A554C]">
                  Retail price when MSRP is absent:{" "}
                  <strong className="font-mono text-[#191815]">
                    Wholesale ×{" "}
                    {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}
                  </strong>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {MARKUP_PRESETS.map((preset) => {
                    const active = Math.abs(markupMultiplier - preset) < 0.001;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handlePresetClick(preset)}
                        className={`rounded px-2.5 py-1 font-mono text-xs font-medium transition ${
                          active
                            ? "bg-[#1A4735] text-[#FFFDF9]"
                            : "border border-[#D8D1C4] bg-white text-[#4A463E] hover:border-[#1A4735]"
                        }`}
                      >
                        {preset.toFixed(1)}x
                      </button>
                    );
                  })}
                  <div className="flex items-center rounded border border-[#D8D1C4] bg-white px-2 py-0.5 focus-within:border-[#1A4735]">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="100"
                      aria-label="Custom markup multiplier"
                      value={customMarkupInput}
                      onChange={(e) => handleCustomMarkupChange(e.target.value)}
                      className="w-11 bg-transparent text-right font-mono text-xs font-semibold text-[#191815] outline-none"
                    />
                    <span className="ml-0.5 font-mono text-[11px] text-[#6B665C]">
                      x
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Tactile Overlapping Paper Collage */}
        <div className="lg:col-span-6">
          <ExamplePaperCollage />
        </div>
      </section>

      {/* Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-[#D98B74] bg-[#FDF3F0] p-4 text-sm text-[#7A2E1A]"
        >
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#B8532A]" />
          <div className="flex-1">
            <p className="font-semibold">Could not process this file</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#8E3A23]">
              {errorMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="rounded p-1 text-[#8E3A23] hover:bg-[#F7E2DC]"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Download Success Banner */}
      {downloadSummary && (
        <div className="flex items-start gap-3 rounded-lg border border-[#1A4735]/30 bg-[#EEF5F1] p-4 text-sm text-[#173A2C]">
          <Check className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1A4735]" />
          <div className="flex-1">
            <p className="font-semibold">
              Your Shopify CSV has been downloaded.
            </p>
            <p className="mt-0.5 text-xs text-[#2B5846]">
              <span className="font-mono font-semibold">
                {downloadSummary.fileName}
              </span>
              {downloadSummary.productCount && downloadSummary.variantCount && (
                <>
                  {" "}
                  — {downloadSummary.productCount} products (
                  {downloadSummary.variantCount} variant rows)
                </>
              )}
            </p>
            <p className="mt-1 text-xs text-[#436C5B]">
              Go to Shopify Admin → Products → Import and upload this file.
              Products import safely as <span className="font-mono">draft</span>
              .
            </p>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoadingPreview && (
        <div className="rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] px-6 py-10 text-center">
          <Loader2 className="mx-auto mb-3.5 h-6 w-6 animate-spin text-[#1A4735]" />
          <p className="font-editorial text-xl font-semibold text-[#191815]">
            Reading your catalog and grouping variants…
          </p>
          <p className="mt-1.5 text-xs text-[#6B665C]">
            Matching colors &amp; sizes, preserving leading-zero SKUs, and
            checking tiered wholesale prices (usually 5–15 seconds).
          </p>
        </div>
      )}

      {/* Ledger-Style Preview Table + Unlock Strip */}
      {previewData && !isLoadingPreview && (
        <section className="overflow-hidden rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] shadow-[0_14px_34px_-22px_rgba(25,24,21,0.22)]">
          {/* Table Top Bar */}
          <div className="flex flex-col gap-3 border-b border-[#E2DBD0] bg-[#FAF7F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-editorial text-xl font-bold text-[#1A4735]">
                  Free Preview · {previewData.stats.productCount} of{" "}
                  {previewData.stats.totalDetected ??
                    previewData.stats.productCount}
                  {previewData.stats.hasMoreBeyondSample ? "+" : ""} Products
                </h3>
                <span className="rounded border border-[#D8D1C4] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#4A463E]">
                  30% preview · {previewData.stats.variantCount} rows
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-[#6B665C]">
                CURRENCY: {currency} · MARKUP:{" "}
                {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}x · STATUS:
                draft
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleDownloadCtaClick()}
              disabled={isDownloadingFull || isOpeningCheckout}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1A4735] px-4 py-2.5 text-xs font-semibold text-[#FFFDF9] transition hover:bg-[#143729] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDownloadingFull ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Converting full PDF…
                </>
              ) : isOpeningCheckout ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Opening checkout…
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Export Full CSV ($5.99)
                </>
              )}
            </button>
          </div>

          {/* Data Table */}
          {previewData.products.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6B665C]">
              No products were found in this PDF. Please make sure the document
              contains product names and pricing details.
            </div>
          ) : (
            <div
              className="select-none overflow-x-auto"
              onCopy={(e) => e.preventDefault()}
            >
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2DBD0] bg-[#EFECE3]/70 font-mono text-[11px] uppercase tracking-wider text-[#5A554C]">
                    <th className="px-6 py-3 font-medium">Product / Handle</th>
                    <th className="px-4 py-3 font-medium">Variants</th>
                    <th className="px-4 py-3 font-medium">SKU / Barcode</th>
                    <th className="px-4 py-3 text-right font-medium">Cost</th>
                    <th className="px-4 py-3 text-right font-medium">Price</th>
                    <th className="px-4 py-3 text-center font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE7DC]">
                  {previewData.products.map((product, pIdx) =>
                    product.variants.map((variant, vIdx) => {
                      const isFirst = vIdx === 0;
                      const isSingleDefault =
                        product.variants.length === 1 &&
                        !variant.option1Name &&
                        !variant.option1Value;
                      const retail = getComputedRetail(
                        variant,
                        markupMultiplier
                      );

                      return (
                        <tr
                          key={`${product.handle}-${pIdx}-${vIdx}`}
                          className={`transition hover:bg-[#FAF7F0]/80 ${
                            isFirst
                              ? "border-t border-[#DCD5C7] bg-[#FFFDF9]"
                              : "bg-[#FCFBF7]"
                          }`}
                        >
                          <td className="max-w-xs px-6 py-3.5 align-top">
                            {isFirst ? (
                              <div>
                                <p className="font-semibold text-[#191815]">
                                  {product.title}
                                </p>
                                <p className="mt-0.5 font-mono text-[11px] text-[#7D776C]">
                                  /{product.handle}
                                </p>
                                {(product.vendor || product.productType) && (
                                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                                    {product.vendor && (
                                      <span className="text-[#6B665C]">
                                        {product.vendor}
                                      </span>
                                    )}
                                    {product.vendor && product.productType && (
                                      <span className="text-[#C7BFAF]">·</span>
                                    )}
                                    {product.productType && (
                                      <span className="font-medium text-[#1A4735]">
                                        {product.productType}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="border-l-2 border-[#DCD5C7] pl-3 font-mono text-[11px] text-[#8B8579]">
                                /{product.handle}
                              </div>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            {isSingleDefault ? (
                              <span className="inline-block rounded bg-[#F0ECE2] px-2 py-0.5 font-mono text-[11px] text-[#5C574E]">
                                Default Title
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {variant.option1Value && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#E2DBD0] bg-white px-2 py-0.5 text-xs text-[#191815]">
                                    {variant.option1Name && (
                                      <span className="text-[#8B8579]">
                                        {variant.option1Name}:
                                      </span>
                                    )}
                                    {variant.option1Value}
                                  </span>
                                )}
                                {variant.option2Value && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#E2DBD0] bg-white px-2 py-0.5 text-xs text-[#191815]">
                                    {variant.option2Name && (
                                      <span className="text-[#8B8579]">
                                        {variant.option2Name}:
                                      </span>
                                    )}
                                    {variant.option2Value}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top font-mono text-xs tabular-nums">
                            <p className="font-medium text-[#191815]">
                              {variant.sku || "—"}
                            </p>
                            {variant.barcode && (
                              <p className="mt-0.5 text-[11px] text-[#8B8579]">
                                {variant.barcode}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3.5 text-right align-top font-mono text-xs text-[#6B665C] tabular-nums">
                            {formatPrice(variant.wholesalePrice, currency)}
                          </td>

                          <td className="px-4 py-3.5 text-right align-top tabular-nums">
                            <div className="inline-flex flex-col items-end">
                              <span className="font-mono text-sm font-semibold text-[#191815]">
                                {formatPrice(retail.price, currency)}
                              </span>
                              {retail.isMsrp && (
                                <span className="mt-0.5 font-mono text-[10px] font-medium text-[#7E2B27]">
                                  MSRP used
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-3.5 text-center align-top">
                            {isFirst ? (
                              <span className="font-editorial text-xs italic text-[#6B665C]">
                                Draft
                              </span>
                            ) : (
                              <span className="text-xs text-[#D5CFC2]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Blurred Continuation + Unlock Card */}
          <div className="relative border-t border-[#E2DBD0] bg-[#F7F3EA]">
            <div
              aria-hidden="true"
              className="pointer-events-none select-none divide-y divide-[#E7E1D5] px-6 py-2 opacity-50 blur-[4px]"
            >
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="grid grid-cols-6 items-center gap-4 py-4 text-sm text-[#4A463E]"
                >
                  <div className="col-span-2">
                    <p className="font-semibold">
                      Catalog Product Line Item #{row + 5}
                    </p>
                    <p className="font-mono text-xs text-[#8B8579]">
                      /catalog-product-line-item-{row + 5}
                    </p>
                  </div>
                  <div className="text-xs">Color: Charcoal · Size: M</div>
                  <div className="font-mono text-xs">00841{row}-CH-M</div>
                  <div className="text-right font-mono text-xs">$14.50</div>
                  <div className="text-right font-mono text-sm font-semibold">
                    $29.00
                  </div>
                </div>
              ))}
            </div>

            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-[#F7F3EA] via-[#F7F3EA]/90 to-transparent p-4">
              <div className="w-full max-w-lg rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] p-6 shadow-md">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#7E2B27]">
                    {previewData.stats.lockedCount &&
                    previewData.stats.lockedCount > 0
                      ? `${previewData.stats.lockedCount}${
                          previewData.stats.hasMoreBeyondSample ? "+" : ""
                        } more products locked`
                      : "Full Catalog Export"}
                  </p>
                  <h4 className="font-editorial mt-0.5 text-xl font-bold text-[#191815]">
                    Unlock all products &amp; download the Shopify CSV
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
                    Pay $5.99 once for this file. Includes every product,
                    variant, HTML description, tags, and weight in official
                    17-column Shopify CSV format.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDownloadCtaClick()}
                  disabled={isDownloadingFull || isOpeningCheckout}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1A4735] px-5 py-3 text-sm font-semibold text-[#FFFDF9] transition hover:bg-[#143729] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isDownloadingFull ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Building your full Shopify CSV…
                    </>
                  ) : isOpeningCheckout ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Opening secure checkout…
                    </>
                  ) : (
                    <>
                      <span>Unlock Full CSV — $5.99 One-Time</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                {!isPaymentLive && (
                  <label
                    htmlFor="mvp-bypass-toggle"
                    className="mt-3 flex cursor-pointer items-center justify-center gap-2 text-xs text-[#6B665C] hover:text-[#191815]"
                  >
                    <input
                      id="mvp-bypass-toggle"
                      type="checkbox"
                      checked={bypassPaymentForTest}
                      onChange={(e) => setBypassPaymentForTest(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[#C7BFAF] accent-[#1A4735]"
                    />
                    <span>
                      MVP test mode: skip checkout modal and download CSV
                      directly
                    </span>
                  </label>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Mock Checkout Modal (only when Polar keys are unset locally) */}
      {isCheckoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191815]/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E7E1D5] pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#1A4735]">
                  Order Summary · Test Checkout
                </p>
                <h3
                  id="checkout-modal-title"
                  className="font-editorial mt-0.5 text-lg font-semibold text-[#191815]"
                >
                  Full Shopify CSV Export
                </h3>
              </div>
              <button
                type="button"
                disabled={isDownloadingFull}
                onClick={() => setIsCheckoutModalOpen(false)}
                className="rounded p-1 text-[#6B665C] hover:bg-[#F0ECE2] hover:text-[#191815] disabled:opacity-50"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[#6B665C]">File</dt>
                <dd className="max-w-[210px] truncate font-mono text-xs font-medium text-[#191815]">
                  {selectedFile?.name}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#6B665C]">Retail markup</dt>
                <dd className="font-mono text-xs font-medium text-[#191815]">
                  {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}x
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#6B665C]">Format</dt>
                <dd className="font-mono text-xs text-[#191815]">
                  Shopify Official CSV (UTF-8 BOM)
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-dashed border-[#DFD8CA] pt-3">
                <dt className="font-semibold text-[#191815]">
                  Total (one-time, no subscription)
                </dt>
                <dd className="font-mono text-lg font-bold text-[#1A4735]">
                  $5.99
                </dd>
              </div>
            </dl>

            <p className="mt-4 rounded-md border border-[#E7DCC8] bg-[#FAF4E8] px-3 py-2 text-xs leading-relaxed text-[#7A5424]">
              Preview checkout mode: no real charge is made yet. Live Polar
              checkout activates automatically once configured.
            </p>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                disabled={isDownloadingFull}
                onClick={() => setIsCheckoutModalOpen(false)}
                className="flex-1 rounded-md border border-[#D8D1C4] bg-white px-4 py-2.5 text-xs font-medium text-[#4A463E] hover:border-[#191815]/40 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDownloadingFull}
                onClick={() => void triggerFullCsvDownload()}
                className="inline-flex flex-[2] items-center justify-center gap-2 rounded-md bg-[#1A4735] px-4 py-2.5 text-xs font-semibold text-[#FFFDF9] transition hover:bg-[#143729] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDownloadingFull ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generating CSV…
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Complete Test &amp; Download CSV
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
