"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import type { ProductData, VariantData } from "@/lib/schema";

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4MB
const MARKUP_PRESETS = [1.5, 2.0, 2.5, 3.0];

interface LemonSqueezyEvent {
  event: string;
  data?: {
    order?: {
      data?: {
        id?: string | number;
      };
    };
  };
}

declare global {
  interface Window {
    createLemonSqueezy?: () => void;
    LemonSqueezy?: {
      Setup: (config: {
        eventHandler: (event: LemonSqueezyEvent) => void;
      }) => void;
      Url: {
        Open: (url: string) => void;
        Close: () => void;
      };
    };
  }
}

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

export default function CatalogConverter({
  isPaymentLive = false,
}: CatalogConverterProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [markupMultiplier, setMarkupMultiplier] = useState<number>(2.0);
  const [customMarkupInput, setCustomMarkupInput] = useState<string>("2.0");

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
    async (orderId?: string) => {
      if (!selectedFile) return;

      setIsDownloadingFull(true);
      setErrorMessage(null);

      try {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("mode", "full");
        formData.append("markupMultiplier", String(markupMultiplier));
        if (orderId) {
          formData.append("orderId", orderId);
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

      if (data.mockMode || !data.checkoutUrl) {
        setIsCheckoutModalOpen(true);
        return;
      }

      window.createLemonSqueezy?.();

      if (window.LemonSqueezy) {
        window.LemonSqueezy.Setup({
          eventHandler: (event) => {
            if (event.event === "Checkout.Success") {
              const orderId = event.data?.order?.data?.id;
              window.LemonSqueezy?.Url.Close();
              if (orderId) {
                void triggerFullCsvDownload(String(orderId));
              } else {
                setErrorMessage(
                  "Payment completed, but the order ID could not be read. Please contact support with your receipt."
                );
              }
            }
          },
        });
        window.LemonSqueezy.Url.Open(data.checkoutUrl);
      } else {
        // Fallback if lemon.js failed to load
        window.open(data.checkoutUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not initialize Lemon Squeezy checkout."
      );
    } finally {
      setIsOpeningCheckout(false);
    }
  };

  const currency = previewData?.currency || "USD";

  return (
    <div className="space-y-10">
      {/* Tactile Workbench Slip */}
      <div className="overflow-hidden rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] shadow-[0_1px_2px_rgba(26,25,23,0.05),0_18px_40px_-24px_rgba(26,25,23,0.18)]">
        {/* Workbench Top Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E1D5] bg-[#FAF7F0] px-5 py-3 text-xs text-[#6B665C]">
          <div className="flex items-center gap-2 font-mono">
            <span className="inline-block h-2 w-2 rounded-full bg-[#1E4D3B]" />
            <span>WORKBENCH · SHOPIFY CSV v2026</span>
          </div>
          <span className="font-mono text-[11px]">
            PDF only · Max 4MB · Files never stored
          </span>
        </div>

        <div className="p-5 sm:p-7">
          {/* Markup Setting Row */}
          <div className="mb-6 flex flex-col gap-3.5 border-b border-dashed border-[#DFD8CA] pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B665C]">
                01. Retail Markup Multiplier
              </label>
              <p className="mt-1 text-sm text-[#4A463E]">
                Items without an MSRP are priced at{" "}
                <span className="font-mono font-semibold text-[#1A1917] underline decoration-[#1E4D3B]/40 decoration-2 underline-offset-4">
                  Wholesale × {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}
                </span>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {MARKUP_PRESETS.map((preset) => {
                const active = Math.abs(markupMultiplier - preset) < 0.001;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition ${
                      active
                        ? "bg-[#1A1917] text-[#FFFDF9]"
                        : "border border-[#D8D1C4] bg-white text-[#4A463E] hover:border-[#1A1917]/40 hover:text-[#1A1917]"
                    }`}
                  >
                    {preset.toFixed(1)}x
                  </button>
                );
              })}

              <div className="flex items-center rounded-md border border-[#D8D1C4] bg-white px-2.5 py-1 focus-within:border-[#1E4D3B] focus-within:ring-2 focus-within:ring-[#1E4D3B]/15">
                <span className="mr-1.5 text-[11px] text-[#6B665C]">Custom</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="100"
                  aria-label="Custom markup multiplier"
                  value={customMarkupInput}
                  onChange={(e) => handleCustomMarkupChange(e.target.value)}
                  className="w-12 bg-transparent text-right font-mono text-xs font-semibold text-[#1A1917] outline-none"
                />
                <span className="ml-0.5 font-mono text-[11px] text-[#6B665C]">
                  x
                </span>
              </div>
            </div>
          </div>

          {/* Dropzone */}
          <div>
            <div className="mb-2.5 flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B665C]">
                02. Upload Wholesale PDF
              </span>
              <span className="text-xs text-[#6B665C]">
                Free preview of the first 5 products starts immediately
              </span>
            </div>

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
              className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-9 text-center transition ${
                isDragging
                  ? "border-[#1E4D3B] bg-[#1E4D3B]/6"
                  : selectedFile
                  ? "border-[#C7BFAF] bg-[#FAF7F0] hover:border-[#1E4D3B]"
                  : "border-[#C7BFAF] bg-[#FAF7F0]/70 hover:border-[#1E4D3B] hover:bg-[#FAF7F0]"
              } ${isLoadingPreview ? "pointer-events-none opacity-70" : ""}`}
            >
              {selectedFile ? (
                <div className="flex flex-col items-center gap-2.5">
                  <div className="flex items-center gap-2 rounded-md border border-[#D8D1C4] bg-white px-3.5 py-2 shadow-2xs">
                    <FileText className="h-4 w-4 text-[#1E4D3B]" />
                    <span className="font-mono text-xs font-semibold text-[#1A1917]">
                      {selectedFile.name}
                    </span>
                    <span className="font-mono text-[11px] text-[#6B665C]">
                      ({formatFileSize(selectedFile.size)})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void runPreviewExtraction(
                          selectedFile,
                          markupMultiplier
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D1C4] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1917] transition hover:border-[#1A1917]/40"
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
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#6B665C] transition hover:bg-[#EDE8DD] hover:text-[#1A1917]"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#D8D1C4] bg-white text-[#1E4D3B] transition group-hover:-translate-y-0.5 group-hover:border-[#1E4D3B]">
                    <Upload className="h-4.5 w-4.5" />
                  </div>
                  <p className="text-sm font-semibold text-[#1A1917]">
                    Drop your supplier catalog or price sheet PDF here
                  </p>
                  <p className="mt-1 text-xs text-[#6B665C]">
                    Or click to browse · Works on tables, lookbooks, and
                    narrative line sheets
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-lg border border-[#D98B74] bg-[#FDF3F0] p-4 text-sm text-[#7A2E1A]"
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
            <div className="mt-5 flex items-start gap-3 rounded-lg border border-[#1E4D3B]/30 bg-[#EEF5F1] p-4 text-sm text-[#173A2C]">
              <Check className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1E4D3B]" />
              <div className="flex-1">
                <p className="font-semibold">
                  Your Shopify CSV has been downloaded.
                </p>
                <p className="mt-0.5 text-xs text-[#2B5846]">
                  <span className="font-mono font-semibold">
                    {downloadSummary.fileName}
                  </span>
                  {downloadSummary.productCount &&
                    downloadSummary.variantCount && (
                      <>
                        {" "}
                        — {downloadSummary.productCount} products (
                        {downloadSummary.variantCount} variant rows)
                      </>
                    )}
                </p>
                <p className="mt-1 text-xs text-[#436C5B]">
                  Go to Shopify Admin → Products → Import and upload this file.
                  Products import safely as{" "}
                  <span className="font-mono">draft</span>.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Loading State */}
      {isLoadingPreview && (
        <div className="rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] px-6 py-10 text-center">
          <Loader2 className="mx-auto mb-3.5 h-6 w-6 animate-spin text-[#1E4D3B]" />
          <p className="font-editorial text-lg font-semibold text-[#1A1917]">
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
        <section className="overflow-hidden rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] shadow-[0_1px_2px_rgba(26,25,23,0.05),0_18px_40px_-24px_rgba(26,25,23,0.16)]">
          {/* Table Top Bar */}
          <div className="flex flex-col gap-3 border-b border-[#E2DBD0] bg-[#FAF7F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-editorial text-lg font-semibold text-[#1A1917]">
                  Free Preview · First {previewData.stats.productCount} Products
                </h3>
                <span className="rounded border border-[#D8D1C4] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#4A463E]">
                  {previewData.stats.variantCount} rows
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
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1E4D3B] px-4 py-2.5 text-xs font-semibold text-[#FFFDF9] transition hover:bg-[#173B2D] disabled:cursor-not-allowed disabled:opacity-60"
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
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2DBD0] bg-[#FAF7F0]/60 font-mono text-[11px] uppercase tracking-wider text-[#6B665C]">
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
                                <p className="font-semibold text-[#1A1917]">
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
                                      <span className="font-medium text-[#1E4D3B]">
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
                                  <span className="inline-flex items-center gap-1 rounded border border-[#E2DBD0] bg-white px-2 py-0.5 text-xs text-[#1A1917]">
                                    {variant.option1Name && (
                                      <span className="text-[#8B8579]">
                                        {variant.option1Name}:
                                      </span>
                                    )}
                                    {variant.option1Value}
                                  </span>
                                )}
                                {variant.option2Value && (
                                  <span className="inline-flex items-center gap-1 rounded border border-[#E2DBD0] bg-white px-2 py-0.5 text-xs text-[#1A1917]">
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
                            <p className="font-medium text-[#1A1917]">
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
                              <span className="font-mono text-sm font-semibold text-[#1A1917]">
                                {formatPrice(retail.price, currency)}
                              </span>
                              {retail.isMsrp && (
                                <span className="mt-0.5 font-mono text-[10px] font-medium text-[#B8532A]">
                                  MSRP used
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-3.5 text-center align-top">
                            {isFirst ? (
                              <span className="font-mono text-[11px] text-[#6B665C]">
                                draft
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

          {/* Blurred Continuation + Warm Unlock Card */}
          <div className="relative border-t border-[#E2DBD0] bg-[#F7F4EC]">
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

            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-[#F5F2EB] via-[#F5F2EB]/90 to-transparent p-4">
              <div className="w-full max-w-lg rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] p-6 shadow-md">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8532A]">
                    Full Catalog Export
                  </p>
                  <h4 className="font-editorial mt-0.5 text-lg font-semibold text-[#1A1917]">
                    Ready to export the entire catalog?
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
                    Pay $5.99 once for this file. No recurring subscription, no
                    account needed.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDownloadCtaClick()}
                  disabled={isDownloadingFull || isOpeningCheckout}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1E4D3B] px-5 py-3 text-sm font-semibold text-[#FFFDF9] transition hover:bg-[#173B2D] disabled:cursor-not-allowed disabled:opacity-60"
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
                    className="mt-3 flex cursor-pointer items-center justify-center gap-2 text-xs text-[#6B665C] hover:text-[#1A1917]"
                  >
                    <input
                      id="mvp-bypass-toggle"
                      type="checkbox"
                      checked={bypassPaymentForTest}
                      onChange={(e) => setBypassPaymentForTest(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[#C7BFAF] accent-[#1E4D3B]"
                    />
                    <span>
                      MVP test mode: skip checkout modal and download CSV directly
                    </span>
                  </label>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Mock Checkout Modal */}
      {isCheckoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1917]/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E7E1D5] pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#1E4D3B]">
                  Order Summary · Test Checkout
                </p>
                <h3
                  id="checkout-modal-title"
                  className="font-editorial mt-0.5 text-lg font-semibold text-[#1A1917]"
                >
                  Full Shopify CSV Export
                </h3>
              </div>
              <button
                type="button"
                disabled={isDownloadingFull}
                onClick={() => setIsCheckoutModalOpen(false)}
                className="rounded p-1 text-[#6B665C] hover:bg-[#F0ECE2] hover:text-[#1A1917] disabled:opacity-50"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[#6B665C]">File</dt>
                <dd className="max-w-[210px] truncate font-mono text-xs font-medium text-[#1A1917]">
                  {selectedFile?.name}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#6B665C]">Retail markup</dt>
                <dd className="font-mono text-xs font-medium text-[#1A1917]">
                  {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}x
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#6B665C]">Format</dt>
                <dd className="font-mono text-xs text-[#1A1917]">
                  Shopify Official CSV (UTF-8 BOM)
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-dashed border-[#DFD8CA] pt-3">
                <dt className="font-semibold text-[#1A1917]">
                  Total (one-time, no subscription)
                </dt>
                <dd className="font-mono text-lg font-bold text-[#1E4D3B]">
                  $5.99
                </dd>
              </div>
            </dl>

            <p className="mt-4 rounded-md border border-[#E7DCC8] bg-[#FAF4E8] px-3 py-2 text-xs leading-relaxed text-[#7A5424]">
              Preview checkout mode: no real charge is made yet. Live Lemon
              Squeezy checkout is being connected shortly.
            </p>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                disabled={isDownloadingFull}
                onClick={() => setIsCheckoutModalOpen(false)}
                className="flex-1 rounded-md border border-[#D8D1C4] bg-white px-4 py-2.5 text-xs font-medium text-[#4A463E] hover:border-[#1A1917]/40 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDownloadingFull}
                onClick={() => void triggerFullCsvDownload()}
                className="inline-flex flex-[2] items-center justify-center gap-2 rounded-md bg-[#1E4D3B] px-4 py-2.5 text-xs font-semibold text-[#FFFDF9] transition hover:bg-[#173B2D] disabled:cursor-not-allowed disabled:opacity-60"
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
