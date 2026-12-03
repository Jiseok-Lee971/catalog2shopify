"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Download,
  FileText,
  History,
  KeyRound,
  Loader2,
  PencilLine,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import type { CatalogExtraction, ProductData } from "@/lib/schema";
import {
  computeVariantPricing,
  convertToShopifyCsv,
  convertToWooCommerceCsv,
  type CompareAtMode,
  type EditableCatalogExtraction,
  type EditableProductData,
  type EditableVariantData,
  type ExportPlatform,
  type PriceRoundingMode,
} from "@/lib/toShopifyCsv";
import {
  MAX_CLIENT_PDF_BYTES,
  prepareFullUploadChunks,
  preparePreviewUpload,
  type PreparedFullChunks,
} from "@/lib/clientPdfChunker";
import { mergeCatalogExtractions } from "@/lib/mergeCatalogs";
import { sha256Hex } from "@/lib/unlockBinding";

type UnlockSource = "checkout" | "recovery" | "test";

interface PreparedUpload {
  file: File;
  chunks: PreparedFullChunks;
  chunkHashes: string[];
}

const MARKUP_PRESETS = [1.5, 2.0, 2.5, 3.0];
const SAMPLE_PDF_URL = "/sample-wholesale-line-sheet.pdf";
const SAMPLE_PDF_NAME = "sample-wholesale-line-sheet.pdf";
const SAVED_SESSION_STORAGE_KEY = "catalogtocsv_unlocked_session_v1";

interface PersistedUnlockedSession {
  version: 1;
  savedAt: number;
  fileName: string;
  checkoutId: string | null;
  catalog: EditableCatalogExtraction;
  settings: {
    markupMultiplier: number;
    priceRounding: PriceRoundingMode;
    compareAtMode: CompareAtMode;
    vendorOverride: string;
    extraTags: string;
    exportPlatform: ExportPlatform;
  };
}

export interface CatalogConverterProps {
  isPaymentLive?: boolean;
  defaultPlatform?: ExportPlatform;
  heroTitle?: string;
  heroSubtitle?: string;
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
  productCount: number;
  variantCount: number;
  platform: ExportPlatform;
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

function sanitizeBaseFilename(originalName: string): string {
  const base = originalName.replace(/\.pdf$/i, "");
  const safe = base
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return safe || "wholesale-catalog";
}

function triggerBrowserCsvDownload(csvContent: string, fileName: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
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
        <linearGradient
          id="beanieCrown"
          x1="25"
          y1="18"
          x2="155"
          y2="115"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3B593F" />
          <stop offset="48%" stopColor="#2A4430" />
          <stop offset="100%" stopColor="#1B3021" />
        </linearGradient>
        <linearGradient
          id="beanieCuff"
          x1="20"
          y1="92"
          x2="160"
          y2="145"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#35523A" />
          <stop offset="55%" stopColor="#263F2C" />
          <stop offset="100%" stopColor="#182B1E" />
        </linearGradient>
      </defs>

      <ellipse
        cx="90"
        cy="143"
        rx="68"
        ry="8"
        fill="#191815"
        fillOpacity="0.14"
      />
      <path
        d="M27 104C27 52 52 18 90 18C128 18 153 52 153 104H27Z"
        fill="url(#beanieCrown)"
      />
      <path
        d="M90 18V100"
        stroke="#16261A"
        strokeWidth="2.4"
        strokeOpacity="0.55"
      />
      <path
        d="M77 20C74 48 72 74 71 100"
        stroke="#16261A"
        strokeWidth="2.2"
        strokeOpacity="0.5"
      />
      <path
        d="M103 20C106 48 108 74 109 100"
        stroke="#16261A"
        strokeWidth="2.2"
        strokeOpacity="0.5"
      />
      <path
        d="M64 25C58 51 55 76 54 100"
        stroke="#16261A"
        strokeWidth="2.1"
        strokeOpacity="0.48"
      />
      <path
        d="M116 25C122 51 125 76 126 100"
        stroke="#16261A"
        strokeWidth="2.1"
        strokeOpacity="0.48"
      />
      <path
        d="M51 35C44 58 40 79 39 100"
        stroke="#16261A"
        strokeWidth="2"
        strokeOpacity="0.45"
      />
      <path
        d="M129 35C136 58 140 79 141 100"
        stroke="#16261A"
        strokeWidth="2"
        strokeOpacity="0.45"
      />

      <path
        d="M83 22C81 48 80 73 79 98"
        stroke="#5E8062"
        strokeWidth="1.2"
        strokeOpacity="0.32"
      />
      <path
        d="M96 22C98 48 99 73 100 98"
        stroke="#5E8062"
        strokeWidth="1.2"
        strokeOpacity="0.32"
      />
      <path
        d="M70 26C65 51 62 75 61 98"
        stroke="#5E8062"
        strokeWidth="1.1"
        strokeOpacity="0.28"
      />
      <path
        d="M110 26C115 51 118 75 119 98"
        stroke="#5E8062"
        strokeWidth="1.1"
        strokeOpacity="0.28"
      />

      <rect
        x="17"
        y="94"
        width="146"
        height="46"
        rx="12"
        fill="url(#beanieCuff)"
      />
      <path
        d="M28 96H152"
        stroke="#628466"
        strokeWidth="1.4"
        strokeOpacity="0.38"
        strokeLinecap="round"
      />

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
      <div className="relative -rotate-[3deg] rounded-[3px] border border-[#DDD3C0] bg-gradient-to-br from-[#F4ECDC] via-[#EEE5D3] to-[#E6DBC6] p-5 shadow-[0_14px_30px_-14px_rgba(25,24,21,0.28)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-7 w-7 bg-gradient-to-bl from-[#F7F3EA] via-[#F7F3EA] to-transparent"
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-7 w-7 bg-gradient-to-tr from-[#D5C9B2] to-[#F2E9D8] shadow-[-2px_2px_4px_rgba(25,24,21,0.12)]"
          style={{ clipPath: "polygon(0 0, 0 100%, 100% 100%)" }}
        />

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
          className="pointer-events-none absolute top-2.5 right-9 font-mono text-[11px] text-[#9C9280]/70"
        >
          +
        </span>

        <div className="pr-5 pl-2">
          <p className="font-editorial text-[13px] italic text-[#3F3A32]">
            Example supplier PDF
          </p>
          <div className="mt-1 h-[1px] w-full bg-[#9D3B36]/45" />

          <h3 className="font-editorial mt-3 text-[23px] font-bold tracking-[0.06em] text-[#7E2B27] sm:text-[26px]">
            MERINO BEANIE
          </h3>

          <div className="mt-3 grid grid-cols-12 items-center gap-3 pb-10 sm:pb-12">
            <div className="col-span-5">
              <MerinoBeanieIllustration />
            </div>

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
  defaultPlatform = "shopify",
  heroTitle = "Turn wholesale PDFs into Shopify-ready CSVs.",
  heroSubtitle = "Group variants, keep SKUs intact, and preview up to 5 products free.",
}: CatalogConverterProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSampleFile, setIsSampleFile] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Merchandising rules
  const [markupMultiplier, setMarkupMultiplier] = useState<number>(2.0);
  const [customMarkupInput, setCustomMarkupInput] = useState<string>("2.0");
  const [priceRounding, setPriceRounding] = useState<PriceRoundingMode>("none");
  const [compareAtMode, setCompareAtMode] = useState<CompareAtMode>("none");
  const [vendorOverride, setVendorOverride] = useState<string>("");
  const [extraTags, setExtraTags] = useState<string>("");
  const [exportPlatform, setExportPlatform] =
    useState<ExportPlatform>(defaultPlatform);
  const [showMarkupControls, setShowMarkupControls] = useState(false);

  // Preview & Unlock state
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewResponse | null>(null);
  const [unlockedCatalog, setUnlockedCatalog] =
    useState<EditableCatalogExtraction | null>(null);
  const [unlockedFileName, setUnlockedFileName] = useState<string | null>(null);
  const [lastCheckoutId, setLastCheckoutId] = useState<string | null>(null);
  const [savedBackupSession, setSavedBackupSession] =
    useState<PersistedUnlockedSession | null>(null);
  const [copiedRecoveryCode, setCopiedRecoveryCode] = useState(false);

  // 24h cross-device recovery code UI
  const [showRecoveryInput, setShowRecoveryInput] = useState(false);
  const [recoveryCodeInput, setRecoveryCodeInput] = useState("");

  const [extractionProgress, setExtractionProgress] = useState<string | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [bypassPaymentForTest, setBypassPaymentForTest] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isOpeningCheckout, setIsOpeningCheckout] = useState(false);
  const [isDownloadingFull, setIsDownloadingFull] = useState(false);
  const [downloadSummary, setDownloadSummary] =
    useState<DownloadSummary | null>(null);

  // Upload chunks + their hashes, computed once per file. Checkout binds the
  // payment to these hashes, and unlock uploads exactly these bytes.
  const preparedUploadRef = useRef<PreparedUpload | null>(null);

  const getPreparedUpload = useCallback(
    async (file: File): Promise<PreparedUpload> => {
      if (preparedUploadRef.current?.file === file) {
        return preparedUploadRef.current;
      }
      const chunks = await prepareFullUploadChunks(file, 8);
      const chunkHashes = await Promise.all(
        chunks.blobs.map(async (blob) => sha256Hex(await blob.arrayBuffer()))
      );
      const prepared = { file, chunks, chunkHashes };
      preparedUploadRef.current = prepared;
      return prepared;
    },
    []
  );

  // Auto-restore unlocked catalog from localStorage on page load / refresh
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_SESSION_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PersistedUnlockedSession;
      if (
        parsed?.version === 1 &&
        parsed.catalog &&
        Array.isArray(parsed.catalog.products) &&
        parsed.fileName
      ) {
        setUnlockedCatalog(parsed.catalog);
        setUnlockedFileName(parsed.fileName);
        setLastCheckoutId(parsed.checkoutId || null);
        setSavedBackupSession(parsed);
        if (parsed.settings) {
          setMarkupMultiplier(parsed.settings.markupMultiplier || 2.0);
          setCustomMarkupInput(
            String(parsed.settings.markupMultiplier || 2.0)
          );
          setPriceRounding(parsed.settings.priceRounding || "none");
          setCompareAtMode(parsed.settings.compareAtMode || "none");
          setVendorOverride(parsed.settings.vendorOverride || "");
          setExtraTags(parsed.settings.extraTags || "");
          setExportPlatform(parsed.settings.exportPlatform || defaultPlatform);
        }
      }
    } catch {
      // Ignore corrupt storage
    }
  }, [defaultPlatform]);

  // Continuously auto-save edits & rule changes whenever an unlocked catalog is active
  useEffect(() => {
    if (!unlockedCatalog || !unlockedFileName) return;
    const session: PersistedUnlockedSession = {
      version: 1,
      savedAt: Date.now(),
      fileName: unlockedFileName,
      checkoutId: lastCheckoutId,
      catalog: unlockedCatalog,
      settings: {
        markupMultiplier,
        priceRounding,
        compareAtMode,
        vendorOverride,
        extraTags,
        exportPlatform,
      },
    };
    try {
      window.localStorage.setItem(
        SAVED_SESSION_STORAGE_KEY,
        JSON.stringify(session)
      );
      setSavedBackupSession(session);
    } catch {
      // Ignore storage quota errors
    }
  }, [
    compareAtMode,
    exportPlatform,
    extraTags,
    lastCheckoutId,
    markupMultiplier,
    priceRounding,
    unlockedCatalog,
    unlockedFileName,
    vendorOverride,
  ]);

  const restoreSavedSession = () => {
    if (!savedBackupSession) return;
    setPreviewData(null);
    setErrorMessage(null);
    setUnlockedCatalog(savedBackupSession.catalog);
    setUnlockedFileName(savedBackupSession.fileName);
    setLastCheckoutId(savedBackupSession.checkoutId);
    setMarkupMultiplier(savedBackupSession.settings.markupMultiplier);
    setCustomMarkupInput(String(savedBackupSession.settings.markupMultiplier));
    setPriceRounding(savedBackupSession.settings.priceRounding);
    setCompareAtMode(savedBackupSession.settings.compareAtMode);
    setVendorOverride(savedBackupSession.settings.vendorOverride);
    setExtraTags(savedBackupSession.settings.extraTags);
    setExportPlatform(savedBackupSession.settings.exportPlatform);
  };

  const clearSavedSessionPermanently = () => {
    try {
      window.localStorage.removeItem(SAVED_SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    setSavedBackupSession(null);
    setUnlockedCatalog(null);
    setUnlockedFileName(null);
    setLastCheckoutId(null);
    setDownloadSummary(null);
  };

  const activeCurrency =
    unlockedCatalog?.currency || previewData?.currency || "USD";

  const exportCatalogToCsvFile = useCallback(
    (
      catalog: EditableCatalogExtraction,
      platform: ExportPlatform,
      sourceFileName: string
    ) => {
      const csvOptions = {
        markupMultiplier,
        status: "draft" as const,
        priceRounding,
        compareAtMode,
        vendorOverride,
        extraTags,
        currency: catalog.currency || "USD",
      };

      const csv =
        platform === "woocommerce"
          ? convertToWooCommerceCsv(catalog, csvOptions)
          : convertToShopifyCsv(catalog, csvOptions);

      const suffix = platform === "woocommerce" ? "woocommerce" : "shopify";
      const downloadFileName = `${sanitizeBaseFilename(sourceFileName)}-${suffix}.csv`;

      triggerBrowserCsvDownload(csv, downloadFileName);

      const variantCount = catalog.products.reduce(
        (acc, p) => acc + p.variants.length,
        0
      );

      setDownloadSummary({
        fileName: downloadFileName,
        productCount: catalog.products.length,
        variantCount,
        platform,
      });

      track("csv_downloaded", {
        products: catalog.products.length,
        variants: variantCount,
        platform,
      });
    },
    [compareAtMode, extraTags, markupMultiplier, priceRounding, vendorOverride]
  );

  const runPreviewExtraction = useCallback(
    async (file: File, markup: number) => {
      setErrorMessage(null);
      setDownloadSummary(null);
      setUnlockedCatalog(null);
      setIsLoadingPreview(true);
      setPreviewData(null);

      let failedStatus = 0;
      try {
        const prepared = await preparePreviewUpload(file);

        const formData = new FormData();
        formData.append("file", prepared.blob, file.name);
        formData.append("mode", "preview");
        formData.append("markupMultiplier", String(markup));
        if (prepared.wasClientSliced) {
          formData.append("wasClientSliced", "true");
        }

        const res = await fetch("/api/parse-pdf", {
          method: "POST",
          body: formData,
        });

        // Platform errors (e.g. a 504 timeout) return HTML, not JSON
        const payload = await res.json().catch(() => null);

        if (!res.ok || !payload) {
          failedStatus = res.status;
          const detailText = payload?.details ? ` (${payload.details})` : "";
          throw new Error(
            (payload?.error ||
              "Something went wrong while extracting the preview. Please try again.") +
              detailText
          );
        }

        const preview = payload as PreviewResponse;
        setPreviewData(preview);
        track("preview_succeeded", {
          shown: preview.stats.productCount,
          detected: preview.stats.totalDetected ?? preview.stats.productCount,
          locked: preview.stats.lockedCount ?? 0,
        });
      } catch (err) {
        track("preview_failed", { status: failedStatus });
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
    (file: File | null, isSample = false) => {
      if (!file) return;
      setIsSampleFile(isSample);
      setErrorMessage(null);
      setDownloadSummary(null);
      setUnlockedCatalog(null);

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

      if (file.size > MAX_CLIENT_PDF_BYTES) {
        setErrorMessage(
          `File size (${formatFileSize(
            file.size
          )}) exceeds the 25 MB limit. Please compress or split your PDF and try again.`
        );
        return;
      }

      setSelectedFile(file);
      track("preview_started", {
        sizeKb: Math.round(file.size / 1024),
        sample: isSample,
      });
      void runPreviewExtraction(file, markupMultiplier);
    },
    [markupMultiplier, runPreviewExtraction]
  );

  // Lets visitors without a supplier PDF at hand see a real extraction.
  const handleTrySample = async () => {
    setIsLoadingSample(true);
    try {
      const res = await fetch(SAMPLE_PDF_URL);
      if (!res.ok) throw new Error("Could not load the sample PDF.");
      const blob = await res.blob();
      handleFileSelection(
        new File([blob], SAMPLE_PDF_NAME, { type: "application/pdf" }),
        true
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not load the sample PDF."
      );
    } finally {
      setIsLoadingSample(false);
    }
  };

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
    preparedUploadRef.current = null;
    setIsSampleFile(false);
    setSelectedFile(null);
    setPreviewData(null);
    setUnlockedCatalog(null);
    setExtractionProgress(null);
    setErrorMessage(null);
    setDownloadSummary(null);
    setIsCheckoutModalOpen(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const triggerFullCatalogUnlock = useCallback(
    async (checkoutId: string | undefined, via: UnlockSource) => {
      if (!selectedFile) return;

      setIsDownloadingFull(true);
      setErrorMessage(null);
      setExtractionProgress("Preparing PDF pages…");

      let failedStatus = 0;
      try {
        const {
          chunks: { blobs, pageRanges, totalPages },
          chunkHashes,
        } = await getPreparedUpload(selectedFile);
        const chunkManifest = JSON.stringify(chunkHashes);

        const chunkExtractions: CatalogExtraction[] = new Array(blobs.length);
        let nextIndex = 0;
        let completedCount = 0;

        const updateProgress = (currentRange: string) => {
          if (blobs.length === 1) {
            setExtractionProgress(
              `Extracting all ${totalPages} page${totalPages === 1 ? "" : "s"}…`
            );
          } else {
            const pct = Math.round((completedCount / blobs.length) * 100);
            setExtractionProgress(
              `Extracting pages ${currentRange} of ${totalPages} (${pct}% complete)…`
            );
          }
        };

        // Process up to 2 client chunks concurrently to keep server & rate limits smooth
        const concurrency = Math.min(2, blobs.length);
        await Promise.all(
          Array.from({ length: concurrency }, async () => {
            while (nextIndex < blobs.length) {
              const idx = nextIndex;
              nextIndex += 1;
              updateProgress(pageRanges[idx]);

              const formData = new FormData();
              formData.append(
                "file",
                blobs[idx],
                blobs.length > 1
                  ? `${selectedFile.name}-part-${idx + 1}.pdf`
                  : selectedFile.name
              );
              formData.append("mode", "full");
              formData.append("responseFormat", "json");
              formData.append("markupMultiplier", String(markupMultiplier));
              formData.append("chunkManifest", chunkManifest);
              // Legacy fields: only read for checkouts created before chunk manifests
              formData.append("originalFileName", selectedFile.name);
              if (blobs.length > 1) {
                formData.append("wasClientChunked", "true");
              }
              if (checkoutId) {
                formData.append("checkoutId", checkoutId);
              }

              const res = await fetch("/api/parse-pdf", {
                method: "POST",
                body: formData,
              });

              // Platform errors (e.g. a 504 timeout) return HTML, not JSON
              const payload = await res.json().catch(() => null);
              if (!res.ok || !payload) {
                failedStatus = res.status;
                throw new Error(
                  payload?.error ||
                    (res.status === 504
                      ? "This part of the PDF took too long to process. Please try again."
                      : "Failed to extract full catalog data.")
                );
              }

              chunkExtractions[idx] = {
                currency: payload.currency || "USD",
                products: payload.products || [],
              };

              completedCount += 1;
              updateProgress(pageRanges[idx]);
            }
          })
        );

        const merged = mergeCatalogExtractions(chunkExtractions);
        const editableCatalog: EditableCatalogExtraction = {
          currency: merged.currency || "USD",
          products: merged.products.map((p) => ({
            ...p,
            variants: p.variants.map((v) => ({
              ...v,
              customRetailPrice: null,
            })),
          })),
        };

        setUnlockedCatalog(editableCatalog);
        setUnlockedFileName(selectedFile.name);
        setLastCheckoutId(checkoutId || null);
        setShowRecoveryInput(false);
        setRecoveryCodeInput("");
        setIsCheckoutModalOpen(false);

        track("unlock_succeeded", {
          via,
          products: editableCatalog.products.length,
          chunks: blobs.length,
        });

        // Immediately trigger first CSV download so user gets their file right away
        exportCatalogToCsvFile(
          editableCatalog,
          exportPlatform,
          selectedFile.name
        );
      } catch (err) {
        track("unlock_failed", { via, status: failedStatus });
        setIsCheckoutModalOpen(false);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "An error occurred while unlocking and building your CSV."
        );
      } finally {
        setIsDownloadingFull(false);
        setExtractionProgress(null);
      }
    },
    [
      exportCatalogToCsvFile,
      exportPlatform,
      getPreparedUpload,
      markupMultiplier,
      selectedFile,
    ]
  );

  const handleDownloadCtaClick = async () => {
    if (!selectedFile) return;

    // The sample is for trying the preview, not for buying: send them to their own file.
    if (isSampleFile) {
      track("sample_upload_clicked");
      fileInputRef.current?.click();
      return;
    }

    if (!isPaymentLive && bypassPaymentForTest) {
      void triggerFullCatalogUnlock(undefined, "test");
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
      const { chunkHashes } = await getPreparedUpload(selectedFile);
      const fileHash = await sha256Hex(await selectedFile.arrayBuffer());
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: selectedFile.name,
          fileHash,
          chunkHashes,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data) {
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
        track("checkout_paid");
        checkout.close();
        void triggerFullCatalogUnlock(String(data.checkoutId), "checkout");
      });
    } catch (err) {
      track("checkout_failed");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not initialize Polar checkout."
      );
    } finally {
      setIsOpeningCheckout(false);
    }
  };

  // Inline Editor mutation helpers
  const updateProductField = <K extends keyof EditableProductData>(
    productIdx: number,
    field: K,
    value: EditableProductData[K]
  ) => {
    setUnlockedCatalog((prev) => {
      if (!prev) return prev;
      const nextProducts = [...prev.products];
      nextProducts[productIdx] = {
        ...nextProducts[productIdx],
        [field]: value,
      };
      return { ...prev, products: nextProducts };
    });
  };

  const updateVariantField = <K extends keyof EditableVariantData>(
    productIdx: number,
    variantIdx: number,
    field: K,
    value: EditableVariantData[K]
  ) => {
    setUnlockedCatalog((prev) => {
      if (!prev) return prev;
      const nextProducts = [...prev.products];
      const targetProduct = nextProducts[productIdx];
      const nextVariants = [...targetProduct.variants];
      nextVariants[variantIdx] = {
        ...nextVariants[variantIdx],
        [field]: value,
      };
      nextProducts[productIdx] = {
        ...targetProduct,
        variants: nextVariants,
      };
      return { ...prev, products: nextProducts };
    });
  };

  const deleteVariantRow = (productIdx: number, variantIdx: number) => {
    setUnlockedCatalog((prev) => {
      if (!prev) return prev;
      const nextProducts = [...prev.products];
      const targetProduct = nextProducts[productIdx];
      if (targetProduct.variants.length <= 1) {
        nextProducts.splice(productIdx, 1);
      } else {
        const nextVariants = [...targetProduct.variants];
        nextVariants.splice(variantIdx, 1);
        nextProducts[productIdx] = {
          ...targetProduct,
          variants: nextVariants,
        };
      }
      return { ...prev, products: nextProducts };
    });
  };

  const roundingLabel =
    priceRounding === "99"
      ? ".99"
      : priceRounding === "95"
      ? ".95"
      : priceRounding === "whole"
      ? "Whole"
      : "Exact";

  const renderMerchandisingControls = () => (
    <div className="space-y-3.5 rounded-lg border border-[#DCD5C7] bg-[#FFFDF9] p-4 shadow-2xs">
      {/* Row 1: Markup + Psychological Price Rounding */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#6B665C]">
            Wholesale Markup
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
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

        <div>
          <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#6B665C]">
            Price Rounding (Psychological Ending)
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "none", label: "Exact" },
                { id: "99", label: ".99" },
                { id: "95", label: ".95" },
                { id: "whole", label: "Whole ($17)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPriceRounding(opt.id)}
                className={`rounded px-2.5 py-1 font-mono text-xs font-medium transition ${
                  priceRounding === opt.id
                    ? "bg-[#1A4735] text-[#FFFDF9]"
                    : "border border-[#D8D1C4] bg-white text-[#4A463E] hover:border-[#1A4735]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: MSRP / Compare-at Rule + Target Platform */}
      <div className="grid gap-3 border-t border-dashed border-[#E5DFD3] pt-3 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#6B665C]">
            When Supplier Lists MSRP
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCompareAtMode("none")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                compareAtMode === "none"
                  ? "bg-[#1A4735] text-[#FFFDF9]"
                  : "border border-[#D8D1C4] bg-white text-[#4A463E] hover:border-[#1A4735]"
              }`}
            >
              Use MSRP as Price
            </button>
            <button
              type="button"
              onClick={() => setCompareAtMode("msrp_compare")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                compareAtMode === "msrp_compare"
                  ? "bg-[#1A4735] text-[#FFFDF9]"
                  : "border border-[#D8D1C4] bg-white text-[#4A463E] hover:border-[#1A4735]"
              }`}
            >
              Sale Mode (MSRP → Compare-at)
            </button>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#6B665C]">
            Default CSV Format
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setExportPlatform("shopify")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                exportPlatform === "shopify"
                  ? "bg-[#1A4735] text-[#FFFDF9]"
                  : "border border-[#D8D1C4] bg-white text-[#4A463E] hover:border-[#1A4735]"
              }`}
            >
              Shopify CSV
            </button>
            <button
              type="button"
              onClick={() => setExportPlatform("woocommerce")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                exportPlatform === "woocommerce"
                  ? "bg-[#1A4735] text-[#FFFDF9]"
                  : "border border-[#D8D1C4] bg-white text-[#4A463E] hover:border-[#1A4735]"
              }`}
            >
              WooCommerce CSV
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: Bulk Vendor Override + Extra Season Tags */}
      <div className="grid gap-3 border-t border-dashed border-[#E5DFD3] pt-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="vendor-override-input"
            className="block font-mono text-[10.5px] uppercase tracking-wider text-[#6B665C]"
          >
            Override Vendor / Brand (Optional)
          </label>
          <input
            id="vendor-override-input"
            type="text"
            placeholder="Keep PDF supplier name"
            value={vendorOverride}
            onChange={(e) => setVendorOverride(e.target.value)}
            className="mt-1 w-full rounded border border-[#D8D1C4] bg-white px-2.5 py-1.5 text-xs text-[#191815] outline-none placeholder:text-[#A39C8E] focus:border-[#1A4735]"
          />
        </div>

        <div>
          <label
            htmlFor="extra-tags-input"
            className="block font-mono text-[10.5px] uppercase tracking-wider text-[#6B665C]"
          >
            Append Tags to Every Product (Optional)
          </label>
          <input
            id="extra-tags-input"
            type="text"
            placeholder="e.g. FW26, Wholesale, New Arrival"
            value={extraTags}
            onChange={(e) => setExtraTags(e.target.value)}
            className="mt-1 w-full rounded border border-[#D8D1C4] bg-white px-2.5 py-1.5 text-xs text-[#191815] outline-none placeholder:text-[#A39C8E] focus:border-[#1A4735]"
          />
        </div>
      </div>
    </div>
  );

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
            {heroTitle}
          </h1>

          <p className="font-editorial mt-5 max-w-[460px] text-[18px] leading-[1.5] text-[#2F2D28]">
            {heroSubtitle}
          </p>

          {/* Dashed Dropzone Box */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() =>
              !isLoadingPreview &&
              !isDownloadingFull &&
              fileInputRef.current?.click()
            }
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (!isLoadingPreview && !isDownloadingFull) {
                  fileInputRef.current?.click();
                }
              }
            }}
            className={`mt-7 flex cursor-pointer flex-col items-center justify-center rounded-xl border-[1.5px] border-dashed px-6 py-7 text-center transition ${
              isDragging
                ? "border-[#1A4735] bg-[#1A4735]/6"
                : "border-[#B8AFA0] bg-[#FAF6ED]/70 hover:border-[#1A4735] hover:bg-[#FBF8F0]"
            } ${
              isLoadingPreview || isDownloadingFull
                ? "pointer-events-none opacity-75"
                : ""
            }`}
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
                  or drop it here · PDF up to 25 MB (tables &amp; lookbooks)
                </p>
              </>
            )}
          </div>

          {/* No PDF at hand: run a real extraction on a fictional sample */}
          {!selectedFile && (
            <p className="mt-2.5 text-center text-[13px] text-[#4A463E]">
              No PDF handy?{" "}
              <button
                type="button"
                onClick={() => void handleTrySample()}
                disabled={isLoadingSample}
                className="font-semibold text-[#1A4735] underline decoration-[#1A4735]/40 underline-offset-2 transition hover:decoration-[#1A4735] disabled:opacity-60"
              >
                {isLoadingSample ? "Loading sample…" : "Try a sample line sheet"}
              </button>{" "}
              <a
                href={SAMPLE_PDF_URL}
                target="_blank"
                rel="noopener"
                className="text-[#6B665C] underline decoration-[#6B665C]/30 underline-offset-2 hover:text-[#191815]"
              >
                (view the PDF)
              </a>
            </p>
          )}

          {/* Pricing Line + Discreet Pricing Rules Button */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-editorial text-[17px] text-[#2A2824]">
                Full CSV{" "}
                <span className="font-sans text-[19px] font-bold text-[#1A4735]">
                  $5.99
                </span>{" "}
                per file · No subscription
              </p>
              <p className="mt-0.5 text-[12px] text-[#6B665C]">
                Full refund within 14 days if extraction fails ·{" "}
                <a
                  href="/refund"
                  className="underline decoration-[#6B665C]/30 underline-offset-2 hover:text-[#191815]"
                >
                  policy
                </a>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowMarkupControls((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D0C1] bg-[#FFFDF9] px-2.5 py-1 font-mono text-[11px] text-[#4A463E] transition hover:border-[#1A4735] hover:text-[#1A4735]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              Rules: {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}x ·{" "}
              {roundingLabel}
            </button>
          </div>

          {/* Collapsible Merchandising Rules */}
          {showMarkupControls && (
            <div className="mt-3">{renderMerchandisingControls()}</div>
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
              {downloadSummary.platform === "woocommerce"
                ? "Your WooCommerce CSV has been downloaded."
                : "Your Shopify CSV has been downloaded."}
            </p>
            <p className="mt-0.5 text-xs text-[#2B5846]">
              <span className="font-mono font-semibold">
                {downloadSummary.fileName}
              </span>{" "}
              — {downloadSummary.productCount} products (
              {downloadSummary.variantCount} variant rows)
            </p>
            <p className="mt-1 text-xs text-[#436C5B]">
              You can edit any title, SKU, option, or price in the unlocked
              table below and re-download as many times as you like.
            </p>
          </div>
        </div>
      )}

      {/* Loading State (Preview or Full Multi-Chunk Extraction) */}
      {(isLoadingPreview || isDownloadingFull) && (
        <div className="rounded-xl border border-[#D8D1C4] bg-[#FFFDF9] px-6 py-10 text-center">
          <Loader2 className="mx-auto mb-3.5 h-6 w-6 animate-spin text-[#1A4735]" />
          <p className="font-editorial text-xl font-semibold text-[#191815]">
            {isDownloadingFull
              ? extractionProgress ||
                "Extracting full catalog and unlocking inline editor…"
              : "Reading your catalog and grouping variants…"}
          </p>
          <p className="mt-1.5 text-xs text-[#6B665C]">
            Matching colors &amp; sizes, preserving leading-zero SKUs, and
            checking tiered wholesale prices.
          </p>
        </div>
      )}

      {/* Banner to switch back if user is previewing a new PDF while a paid session is saved */}
      {!unlockedCatalog && savedBackupSession && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1A4735]/30 bg-[#EEF5F1] px-4 py-3 text-xs text-[#173A2C]">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 shrink-0 text-[#1A4735]" />
            <span>
              Saved unlocked catalog in this browser:{" "}
              <strong className="font-mono font-semibold">
                {savedBackupSession.fileName}
              </strong>{" "}
              ({savedBackupSession.catalog.products.length} products)
            </span>
          </div>
          <button
            type="button"
            onClick={restoreSavedSession}
            className="rounded-md bg-[#1A4735] px-3 py-1.5 font-semibold text-[#FFFDF9] transition hover:bg-[#143729]"
          >
            Reopen Unlocked Editor →
          </button>
        </div>
      )}

      {/* UNLOCKED FULL INLINE SPREADSHEET EDITOR */}
      {unlockedCatalog && !isDownloadingFull && unlockedFileName && (
        <section className="overflow-hidden rounded-xl border border-[#1A4735]/35 bg-[#FFFDF9] shadow-[0_16px_40px_-22px_rgba(25,24,21,0.24)]">
          {/* Unlocked Editor Top Toolbar */}
          <div className="flex flex-col gap-4 border-b border-[#E2DBD0] bg-[#FAF7F0] px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-[#1A4735] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#FFFDF9]">
                    <PencilLine className="h-3 w-3" />
                    UNLOCKED · AUTO-SAVED IN BROWSER
                  </span>
                  <h3 className="font-editorial text-xl font-bold text-[#191815]">
                    {unlockedCatalog.products.length} Products ·{" "}
                    {unlockedCatalog.products.reduce(
                      (acc, p) => acc + p.variants.length,
                      0
                    )}{" "}
                    Variant Rows
                  </h3>
                  <span className="font-mono text-[11px] text-[#6B665C]">
                    ({unlockedFileName})
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5A554C]">
                  <span>
                    Edits auto-save locally—even if you refresh or close this
                    tab, your unlocked catalog stays ready to re-download.
                  </span>
                  {lastCheckoutId && (
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(lastCheckoutId);
                        setCopiedRecoveryCode(true);
                        setTimeout(() => setCopiedRecoveryCode(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 rounded border border-[#D8D1C4] bg-white px-2 py-0.5 font-mono text-[10.5px] text-[#1A4735] hover:border-[#1A4735]"
                      title="Save this 24h recovery code if switching computers"
                    >
                      <Copy className="h-2.5 w-2.5" />
                      {copiedRecoveryCode
                        ? "Copied recovery code!"
                        : `24h Recovery ID: ${lastCheckoutId.slice(0, 8)}…`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearSavedSessionPermanently}
                    className="font-mono text-[10.5px] text-[#8B8579] underline hover:text-[#7E2B27]"
                  >
                    Clear saved session
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportCatalogToCsvFile(
                      unlockedCatalog,
                      "shopify",
                      unlockedFileName
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1A4735] px-4 py-2.5 text-xs font-semibold text-[#FFFDF9] shadow-2xs transition hover:bg-[#143729]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Shopify CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportCatalogToCsvFile(
                      unlockedCatalog,
                      "woocommerce",
                      unlockedFileName
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#1A4735] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1A4735] transition hover:bg-[#EEF5F1]"
                >
                  <Download className="h-3.5 w-3.5" />
                  WooCommerce CSV
                </button>
              </div>
            </div>

            {/* Always-Accessible Merchandising Bar inside Editor */}
            {renderMerchandisingControls()}
          </div>

          {/* Editable Spreadsheet Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2DBD0] bg-[#EFECE3]/80 font-mono text-[10.5px] uppercase tracking-wider text-[#5A554C]">
                  <th className="min-w-[230px] px-4 py-3 font-medium">
                    Product Title / Vendor / Type
                  </th>
                  <th className="min-w-[180px] px-3 py-3 font-medium">
                    Option 1 / Option 2
                  </th>
                  <th className="min-w-[150px] px-3 py-3 font-medium">
                    SKU / Barcode
                  </th>
                  <th className="min-w-[105px] px-3 py-3 text-right font-medium">
                    Cost ({activeCurrency})
                  </th>
                  <th className="min-w-[130px] px-3 py-3 text-right font-medium">
                    Retail Price ({activeCurrency})
                  </th>
                  <th className="w-10 px-3 py-3 text-center font-medium">
                    Row
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DC]">
                {unlockedCatalog.products.map((product, pIdx) =>
                  product.variants.map((variant, vIdx) => {
                    const isFirst = vIdx === 0;
                    const pricing = computeVariantPricing(variant, {
                      markupMultiplier,
                      priceRounding,
                      compareAtMode,
                      currency: activeCurrency,
                    });

                    return (
                      <tr
                        key={`${product.handle}-${pIdx}-${vIdx}`}
                        className={
                          isFirst
                            ? "border-t border-[#DCD5C7] bg-[#FFFDF9]"
                            : "bg-[#FCFBF7]"
                        }
                      >
                        {/* Title / Vendor / Type */}
                        <td className="px-4 py-2.5 align-top">
                          {isFirst ? (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={product.title}
                                onChange={(e) =>
                                  updateProductField(
                                    pIdx,
                                    "title",
                                    e.target.value
                                  )
                                }
                                aria-label="Product title"
                                className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold text-[#191815] transition hover:border-[#D8D1C4] focus:border-[#1A4735] focus:bg-white focus:outline-none"
                              />
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  placeholder="Vendor"
                                  value={
                                    vendorOverride || (product.vendor ?? "")
                                  }
                                  disabled={Boolean(vendorOverride)}
                                  onChange={(e) =>
                                    updateProductField(
                                      pIdx,
                                      "vendor",
                                      e.target.value || null
                                    )
                                  }
                                  className="w-1/2 rounded border border-[#E7E1D4] bg-[#FAF8F2] px-1.5 py-0.5 text-[11px] text-[#5A554C] focus:border-[#1A4735] focus:bg-white focus:outline-none disabled:opacity-60"
                                />
                                <input
                                  type="text"
                                  placeholder="Product Type"
                                  value={product.productType ?? ""}
                                  onChange={(e) =>
                                    updateProductField(
                                      pIdx,
                                      "productType",
                                      e.target.value || null
                                    )
                                  }
                                  className="w-1/2 rounded border border-[#E7E1D4] bg-[#FAF8F2] px-1.5 py-0.5 text-[11px] text-[#1A4735] focus:border-[#1A4735] focus:bg-white focus:outline-none"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="border-l-2 border-[#DCD5C7] py-1 pl-3 font-mono text-[11px] text-[#8B8579]">
                              /{product.handle}
                            </div>
                          )}
                        </td>

                        {/* Options */}
                        <td className="px-3 py-2.5 align-top">
                          <div className="space-y-1">
                            <input
                              type="text"
                              placeholder="Default Title"
                              value={variant.option1Value ?? ""}
                              onChange={(e) =>
                                updateVariantField(
                                  pIdx,
                                  vIdx,
                                  "option1Value",
                                  e.target.value || null
                                )
                              }
                              className="w-full rounded border border-[#E7E1D4] bg-white px-2 py-1 text-xs text-[#191815] focus:border-[#1A4735] focus:outline-none"
                            />
                            {(variant.option2Name || variant.option2Value) && (
                              <input
                                type="text"
                                placeholder="Option 2 value"
                                value={variant.option2Value ?? ""}
                                onChange={(e) =>
                                  updateVariantField(
                                    pIdx,
                                    vIdx,
                                    "option2Value",
                                    e.target.value || null
                                  )
                                }
                                className="w-full rounded border border-[#E7E1D4] bg-white px-2 py-1 text-xs text-[#191815] focus:border-[#1A4735] focus:outline-none"
                              />
                            )}
                          </div>
                        </td>

                        {/* SKU & Barcode */}
                        <td className="px-3 py-2.5 align-top font-mono">
                          <div className="space-y-1">
                            <input
                              type="text"
                              placeholder="SKU"
                              value={variant.sku ?? ""}
                              onChange={(e) =>
                                updateVariantField(
                                  pIdx,
                                  vIdx,
                                  "sku",
                                  e.target.value || null
                                )
                              }
                              className="w-full rounded border border-[#E7E1D4] bg-white px-2 py-1 text-xs text-[#191815] focus:border-[#1A4735] focus:outline-none"
                            />
                            <input
                              type="text"
                              placeholder="Barcode / UPC"
                              value={variant.barcode ?? ""}
                              onChange={(e) =>
                                updateVariantField(
                                  pIdx,
                                  vIdx,
                                  "barcode",
                                  e.target.value || null
                                )
                              }
                              className="w-full rounded border border-[#E7E1D4] bg-[#FAF8F2] px-2 py-0.5 text-[10.5px] text-[#6B665C] focus:border-[#1A4735] focus:bg-white focus:outline-none"
                            />
                          </div>
                        </td>

                        {/* Wholesale Cost */}
                        <td className="px-3 py-2.5 text-right align-top font-mono tabular-nums">
                          <input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            value={variant.wholesalePrice ?? ""}
                            onChange={(e) => {
                              const raw = e.target.value;
                              updateVariantField(
                                pIdx,
                                vIdx,
                                "wholesalePrice",
                                raw === "" ? null : Number(raw)
                              );
                            }}
                            className="w-24 rounded border border-[#E7E1D4] bg-white px-2 py-1 text-right text-xs text-[#4A463E] focus:border-[#1A4735] focus:outline-none"
                          />
                        </td>

                        {/* Retail Price (Formula or Custom Override) */}
                        <td className="px-3 py-2.5 text-right align-top font-mono tabular-nums">
                          <div className="inline-flex flex-col items-end gap-1">
                            <div className="flex items-center gap-1">
                              {pricing.isCustomOverride && (
                                <button
                                  type="button"
                                  title="Reset to formula price"
                                  onClick={() =>
                                    updateVariantField(
                                      pIdx,
                                      vIdx,
                                      "customRetailPrice",
                                      null
                                    )
                                  }
                                  className="rounded p-0.5 text-[#7E2B27] hover:bg-[#FAF0EE]"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                              )}
                              <input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={
                                  pricing.price !== null
                                    ? Number(pricing.price.toFixed(2))
                                    : ""
                                }
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  updateVariantField(
                                    pIdx,
                                    vIdx,
                                    "customRetailPrice",
                                    raw === "" ? null : Number(raw)
                                  );
                                }}
                                className={`w-24 rounded border px-2 py-1 text-right text-xs font-semibold focus:border-[#1A4735] focus:outline-none ${
                                  pricing.isCustomOverride
                                    ? "border-[#7E2B27]/50 bg-[#FDF8F6] text-[#7E2B27]"
                                    : "border-[#E7E1D4] bg-white text-[#191815]"
                                }`}
                              />
                            </div>
                            {pricing.compareAtPrice !== null && (
                              <span className="text-[10px] text-[#7D776C] line-through">
                                {formatPrice(
                                  pricing.compareAtPrice,
                                  activeCurrency
                                )}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Delete Variant Row */}
                        <td className="px-3 py-2.5 text-center align-top">
                          <button
                            type="button"
                            onClick={() => deleteVariantRow(pIdx, vIdx)}
                            title="Remove row"
                            className="rounded p-1 text-[#9C9486] transition hover:bg-[#FDF3F0] hover:text-[#B8532A]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* PREVIEW TABLE + BLURRED PAYWALL (Shown before unlock) */}
      {previewData &&
        !unlockedCatalog &&
        !isLoadingPreview &&
        !isDownloadingFull && (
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
                    {isSampleFile ? "Sample" : "Free preview"} ·{" "}
                    {previewData.stats.variantCount} rows
                  </span>
                </div>
                {isSampleFile && (
                  <p className="mt-1 text-xs text-[#7E2B27]">
                    This is a fictional sample. Upload your own supplier PDF to
                    get a full CSV.
                  </p>
                )}
                <p className="mt-0.5 font-mono text-[11px] text-[#6B665C]">
                  CURRENCY: {activeCurrency} · MARKUP:{" "}
                  {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}x ·
                  ROUNDING: {roundingLabel} · FORMAT:{" "}
                  {exportPlatform.toUpperCase()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMarkupControls((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#D7D0C1] bg-white px-3 py-2 text-xs font-medium text-[#3F3C36] transition hover:border-[#1A4735]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Pricing &amp; Tag Rules
                </button>

                <button
                  type="button"
                  onClick={() => void handleDownloadCtaClick()}
                  disabled={isDownloadingFull || isOpeningCheckout}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1A4735] px-4 py-2 text-xs font-semibold text-[#FFFDF9] transition hover:bg-[#143729] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isOpeningCheckout ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Opening checkout…
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      {isSampleFile
                        ? "Upload your own PDF"
                        : "Unlock & Edit Full CSV ($5.99)"}
                    </>
                  )}
                </button>
              </div>
            </div>

            {showMarkupControls && (
              <div className="border-b border-[#E2DBD0] bg-[#FAF7F0]/50 px-5 py-3.5 sm:px-6">
                {renderMerchandisingControls()}
              </div>
            )}

            {/* Data Table */}
            {previewData.products.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#6B665C]">
                No products were found in this PDF. Please make sure the
                document contains product names and pricing details.
              </div>
            ) : (
              <div
                className="select-none overflow-x-auto"
                onCopy={(e) => e.preventDefault()}
              >
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2DBD0] bg-[#EFECE3]/70 font-mono text-[11px] uppercase tracking-wider text-[#5A554C]">
                      <th className="px-6 py-3 font-medium">
                        Product / Handle
                      </th>
                      <th className="px-4 py-3 font-medium">Variants</th>
                      <th className="px-4 py-3 font-medium">SKU / Barcode</th>
                      <th className="px-4 py-3 text-right font-medium">Cost</th>
                      <th className="px-4 py-3 text-right font-medium">
                        Price
                      </th>
                      <th className="px-4 py-3 text-center font-medium">
                        Status
                      </th>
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
                        const pricing = computeVariantPricing(variant, {
                          markupMultiplier,
                          priceRounding,
                          compareAtMode,
                          currency: activeCurrency,
                        });
                        const displayVendor =
                          vendorOverride.trim() || product.vendor;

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
                                  {(displayVendor || product.productType) && (
                                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                                      {displayVendor && (
                                        <span className="text-[#6B665C]">
                                          {displayVendor}
                                        </span>
                                      )}
                                      {displayVendor && product.productType && (
                                        <span className="text-[#C7BFAF]">
                                          ·
                                        </span>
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
                              {formatPrice(
                                variant.wholesalePrice,
                                activeCurrency
                              )}
                            </td>

                            <td className="px-4 py-3.5 text-right align-top tabular-nums">
                              <div className="inline-flex flex-col items-end">
                                <span className="font-mono text-sm font-semibold text-[#191815]">
                                  {formatPrice(pricing.price, activeCurrency)}
                                </span>
                                {pricing.compareAtPrice !== null ? (
                                  <span className="mt-0.5 font-mono text-[10px] text-[#7D776C] line-through">
                                    {formatPrice(
                                      pricing.compareAtPrice,
                                      activeCurrency
                                    )}
                                  </span>
                                ) : pricing.isMsrpUsed ? (
                                  <span className="mt-0.5 font-mono text-[10px] font-medium text-[#7E2B27]">
                                    MSRP used
                                  </span>
                                ) : null}
                              </div>
                            </td>

                            <td className="px-4 py-3.5 text-center align-top">
                              {isFirst ? (
                                <span className="font-editorial text-xs italic text-[#6B665C]">
                                  Draft
                                </span>
                              ) : (
                                <span className="text-xs text-[#D5CFC2]">
                                  —
                                </span>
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
                      $28.99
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
                        : "Full Catalog Export + Inline Editor"}
                    </p>
                    <h4 className="font-editorial mt-0.5 text-xl font-bold text-[#191815]">
                      Unlock all products, edit inline &amp; export CSV
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
                      One-time $5.99 payment unlocks the{" "}
                      <strong className="font-semibold text-[#191815]">
                        interactive spreadsheet editor
                      </strong>{" "}
                      with unlimited Shopify &amp; WooCommerce CSV re-downloads.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDownloadCtaClick()}
                    disabled={isDownloadingFull || isOpeningCheckout}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1A4735] px-5 py-3 text-sm font-semibold text-[#FFFDF9] transition hover:bg-[#143729] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isOpeningCheckout ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Opening secure checkout…
                      </>
                    ) : (
                      <>
                        <span>
                          {isSampleFile
                            ? "Try it with your own supplier PDF"
                            : "Unlock Full Editor & CSV — $5.99 One-Time"}
                        </span>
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
                        onChange={(e) =>
                          setBypassPaymentForTest(e.target.checked)
                        }
                        className="h-3.5 w-3.5 rounded border-[#C7BFAF] accent-[#1A4735]"
                      />
                      <span>
                        MVP test mode: skip checkout modal and unlock editor
                        directly
                      </span>
                    </label>
                  )}

                  {/* 24h Cross-Device Recovery Code Option */}
                  <div className="mt-3 border-t border-[#ECE7DC] pt-2.5 text-center">
                    {!showRecoveryInput ? (
                      <button
                        type="button"
                        onClick={() => setShowRecoveryInput(true)}
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[#6B665C] transition hover:text-[#1A4735]"
                      >
                        <KeyRound className="h-3 w-3" />
                        Already paid within 24h? Restore with recovery ID
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          placeholder="Paste 24h Recovery / Checkout ID"
                          value={recoveryCodeInput}
                          onChange={(e) => setRecoveryCodeInput(e.target.value)}
                          className="flex-1 rounded border border-[#D8D1C4] bg-white px-2.5 py-1.5 font-mono text-xs text-[#191815] outline-none focus:border-[#1A4735]"
                        />
                        <button
                          type="button"
                          disabled={!recoveryCodeInput.trim()}
                          onClick={() =>
                            void triggerFullCatalogUnlock(
                              recoveryCodeInput.trim(),
                              "recovery"
                            )
                          }
                          className="rounded bg-[#1A4735] px-3 py-1.5 text-xs font-semibold text-[#FFFDF9] hover:bg-[#143729] disabled:opacity-50"
                        >
                          Restore
                        </button>
                      </div>
                    )}
                  </div>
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
                  Full Catalog Unlock &amp; Inline Editor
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
                <dt className="text-[#6B665C]">Pricing rule</dt>
                <dd className="font-mono text-xs font-medium text-[#191815]">
                  {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}x ·{" "}
                  {roundingLabel}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#6B665C]">Includes</dt>
                <dd className="font-mono text-xs text-[#191815]">
                  Inline Editor + Shopify &amp; Woo CSV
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
                onClick={() => void triggerFullCatalogUnlock(undefined, "test")}
                className="inline-flex flex-[2] items-center justify-center gap-2 rounded-md bg-[#1A4735] px-4 py-2.5 text-xs font-semibold text-[#FFFDF9] transition hover:bg-[#143729] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDownloadingFull ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Unlocking…
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Unlock Editor &amp; Download CSV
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
