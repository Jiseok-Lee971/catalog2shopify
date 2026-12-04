"use client";

import React, { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { track } from "@/lib/analytics";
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
  Upload,
  X,
} from "lucide-react";
import HeroDemo from "@/components/HeroDemo";
import {
  OPEN_PICKER_EVENT,
  TRY_SAMPLE_EVENT,
} from "@/components/ConverterTriggers";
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
import {
  findPendingUnlock,
  listPendingUnlocks,
  removePendingUnlock,
  savePendingUnlock,
} from "@/lib/pendingUnlock";
import { sha256Hex } from "@/lib/unlockBinding";

type UnlockSource = "checkout" | "recovery" | "retry" | "test";

interface PreparedUpload {
  file: File;
  chunks: PreparedFullChunks;
  chunkHashes: string[];
}

const MARKUP_PRESETS = [1.5, 2.0, 2.5, 3.0];
const SAMPLE_PDF_URL = "/sample-wholesale-line-sheet.pdf";
const SAMPLE_PDF_NAME = "sample-wholesale-line-sheet.pdf";
const SAVED_SESSION_STORAGE_KEY = "catalogtocsv_unlocked_session_v1";
const NON_BREAKING_HYPHEN = String.fromCharCode(0x2011);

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
  heroEyebrow?: string;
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

/** Position of a hero element in the load-in sequence. */
const enterAfter = (ms: number) => ({ "--enter-delay": `${ms}ms` }) as CSSProperties;

export default function CatalogConverter({
  isPaymentLive = false,
  defaultPlatform = "shopify",
  heroEyebrow = "For Shopify and WooCommerce stores",
  heroTitle = "Your supplier sent a PDF. Shopify wants a CSV.",
  heroSubtitle = "Upload a line sheet or price list. Get Shopify import rows with variants grouped and SKUs copied exactly as printed.",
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
  // The selected file if it was already paid for but not delivered yet
  const [paidFile, setPaidFile] = useState<File | null>(null);
  const hasPaidPending = selectedFile !== null && paidFile === selectedFile;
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

  // Same PDF chosen again after an interrupted unlock: offer to finish it
  useEffect(() => {
    if (!selectedFile || listPendingUnlocks().length === 0) return;
    let cancelled = false;
    getPreparedUpload(selectedFile)
      .then(({ chunkHashes }) => {
        if (!cancelled && findPendingUnlock(chunkHashes)) {
          setPaidFile(selectedFile);
        }
      })
      .catch(() => {
        // An unreadable PDF is reported when the user tries to unlock it
      });
    return () => {
      cancelled = true;
    };
  }, [selectedFile, getPreparedUpload]);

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

  // "Choose a PDF" and "Try the sample" buttons elsewhere on the page
  // (header, pricing card, closing banner) reach the converter through these
  // events. The handlers are refreshed after every render so they always see
  // current state; the listeners are attached once.
  const externalTriggersRef = useRef({
    openPicker: () => {},
    trySample: () => {},
  });
  useEffect(() => {
    const busy = isLoadingPreview || isDownloadingFull || isLoadingSample;
    const scrollToConverter = () =>
      document
        .getElementById("convert")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    externalTriggersRef.current = {
      openPicker: () => {
        scrollToConverter();
        if (!busy) fileInputRef.current?.click();
      },
      trySample: () => {
        scrollToConverter();
        if (!busy) void handleTrySample();
      },
    };
  });
  useEffect(() => {
    const onOpenPicker = () => externalTriggersRef.current.openPicker();
    const onTrySample = () => externalTriggersRef.current.trySample();
    window.addEventListener(OPEN_PICKER_EVENT, onOpenPicker);
    window.addEventListener(TRY_SAMPLE_EVENT, onTrySample);
    return () => {
      window.removeEventListener(OPEN_PICKER_EVENT, onOpenPicker);
      window.removeEventListener(TRY_SAMPLE_EVENT, onTrySample);
    };
  }, []);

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
        if (checkoutId) removePendingUnlock(checkoutId);
        setPaidFile(null);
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
        const message =
          err instanceof Error
            ? err.message
            : "An error occurred while unlocking and building your CSV.";
        const isPaid = listPendingUnlocks().some(
          (p) => p.checkoutId === checkoutId
        );
        if (isPaid && via === "retry" && failedStatus === 402) {
          // The server refuses this receipt: stop reusing it so a new checkout can open
          removePendingUnlock(checkoutId!);
          setPaidFile(null);
          setErrorMessage(`${message} Recovery ID: ${checkoutId}`);
        } else if (isPaid) {
          setErrorMessage(
            `${message} Your payment is saved in this browser: press the unlock button again to retry at no extra charge. Recovery ID: ${checkoutId}`
          );
        } else {
          setErrorMessage(message);
        }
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

    try {
      const { chunkHashes } = await getPreparedUpload(selectedFile);

      // Already paid for this exact PDF: finish that unlock, never charge twice
      const pending = findPendingUnlock(chunkHashes);
      if (pending) {
        await triggerFullCatalogUnlock(pending.checkoutId, "retry");
        return;
      }

      track("checkout_opened");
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
        savePendingUnlock({
          checkoutId: String(data.checkoutId),
          fileName: selectedFile.name,
          manifest: chunkHashes.join(","),
          paidAt: Date.now(),
        });
        setPaidFile(selectedFile);
        track("checkout_paid", {
          value: 5.99,
          currency: "USD",
          transaction_id: String(data.checkoutId),
        });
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
    <div className="space-y-3.5 rounded-lg border border-[#E0E0DA] bg-[#FFFFFF] p-4 shadow-2xs">
      {/* Row 1: Markup + Psychological Price Rounding */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#5F6468]">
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
                      ? "bg-[#17483A] text-[#FFFFFF]"
                      : "border border-[#DADBD5] bg-white text-[#474C50] hover:border-[#17483A]"
                  }`}
                >
                  {preset.toFixed(1)}x
                </button>
              );
            })}
            <div className="flex items-center rounded border border-[#DADBD5] bg-white px-2 py-0.5 focus-within:border-[#17483A]">
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="100"
                aria-label="Custom markup multiplier"
                value={customMarkupInput}
                onChange={(e) => handleCustomMarkupChange(e.target.value)}
                className="w-11 bg-transparent text-right font-mono text-xs font-semibold text-[#16181A] outline-none"
              />
              <span className="ml-0.5 font-mono text-[11px] text-[#5F6468]">
                x
              </span>
            </div>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#5F6468]">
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
                    ? "bg-[#17483A] text-[#FFFFFF]"
                    : "border border-[#DADBD5] bg-white text-[#474C50] hover:border-[#17483A]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: MSRP / Compare-at Rule + Target Platform */}
      <div className="grid gap-3 border-t border-dashed border-[#E6E6E1] pt-3 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#5F6468]">
            When Supplier Lists MSRP
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCompareAtMode("none")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                compareAtMode === "none"
                  ? "bg-[#17483A] text-[#FFFFFF]"
                  : "border border-[#DADBD5] bg-white text-[#474C50] hover:border-[#17483A]"
              }`}
            >
              Use MSRP as Price
            </button>
            <button
              type="button"
              onClick={() => setCompareAtMode("msrp_compare")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                compareAtMode === "msrp_compare"
                  ? "bg-[#17483A] text-[#FFFFFF]"
                  : "border border-[#DADBD5] bg-white text-[#474C50] hover:border-[#17483A]"
              }`}
            >
              Sale Mode (MSRP → Compare-at)
            </button>
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10.5px] uppercase tracking-wider text-[#5F6468]">
            Default CSV Format
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setExportPlatform("shopify")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                exportPlatform === "shopify"
                  ? "bg-[#17483A] text-[#FFFFFF]"
                  : "border border-[#DADBD5] bg-white text-[#474C50] hover:border-[#17483A]"
              }`}
            >
              Shopify CSV
            </button>
            <button
              type="button"
              onClick={() => setExportPlatform("woocommerce")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                exportPlatform === "woocommerce"
                  ? "bg-[#17483A] text-[#FFFFFF]"
                  : "border border-[#DADBD5] bg-white text-[#474C50] hover:border-[#17483A]"
              }`}
            >
              WooCommerce CSV
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: Bulk Vendor Override + Extra Season Tags */}
      <div className="grid gap-3 border-t border-dashed border-[#E6E6E1] pt-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="vendor-override-input"
            className="block font-mono text-[10.5px] uppercase tracking-wider text-[#5F6468]"
          >
            Override Vendor / Brand (Optional)
          </label>
          <input
            id="vendor-override-input"
            type="text"
            placeholder="Keep PDF supplier name"
            value={vendorOverride}
            onChange={(e) => setVendorOverride(e.target.value)}
            className="mt-1 w-full rounded border border-[#DADBD5] bg-white px-2.5 py-1.5 text-xs text-[#16181A] outline-none placeholder:text-[#969A9E] focus:border-[#17483A]"
          />
        </div>

        <div>
          <label
            htmlFor="extra-tags-input"
            className="block font-mono text-[10.5px] uppercase tracking-wider text-[#5F6468]"
          >
            Append Tags to Every Product (Optional)
          </label>
          <input
            id="extra-tags-input"
            type="text"
            placeholder="e.g. FW26, Wholesale, New Arrival"
            value={extraTags}
            onChange={(e) => setExtraTags(e.target.value)}
            className="mt-1 w-full rounded border border-[#DADBD5] bg-white px-2.5 py-1.5 text-xs text-[#16181A] outline-none placeholder:text-[#969A9E] focus:border-[#17483A]"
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

      {/* Hero: centered headline and dropzone, then a large recording of a real run */}
      <section id="convert">
        <div className="mx-auto max-w-[920px] text-center">
          <p className="enter text-[14.5px] font-medium tracking-[0.01em] text-[#17483A]">
            {heroEyebrow}
          </p>
          <h1 className="font-display mt-5 text-[42px] font-normal leading-[1.04] tracking-[-0.022em] text-balance text-[#16181A] sm:text-[60px] lg:text-[72px]">
            {/* Non-breaking hyphens keep words like "Shopify-ready" on one line */}
            {/* One sentence per line when the title has two */}
            {heroTitle
              .replace(/-/g, NON_BREAKING_HYPHEN)
              .split(/(?<=\.)\s+/)
              .map((sentence, i) => (
                <span key={sentence} className="enter block" style={enterAfter(90 + i * 130)}>
                  {sentence}
                </span>
              ))}
          </h1>

          <p style={enterAfter(360)} className="enter mx-auto mt-6 max-w-[600px] text-[17px] leading-[1.6] text-pretty text-[#3D4246] sm:text-[19px]">
            {heroSubtitle}
          </p>
        </div>

          {/* Dropzone: the whole box opens the picker */}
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
            aria-label="Choose a PDF or drop it here"
            style={enterAfter(480)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (!isLoadingPreview && !isDownloadingFull) {
                  fileInputRef.current?.click();
                }
              }
            }}
            className={`enter group mx-auto mt-10 flex w-full max-w-[560px] cursor-pointer flex-col items-center justify-center gap-3.5 rounded-[20px] border-[1.5px] border-dashed bg-white/70 px-6 pb-[26px] pt-[30px] text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17483A] ${
              isDragging
                ? "border-[#17483A] bg-[#F3F7F5]"
                : "border-[#CDCEC7] hover:border-[#17483A]/60"
            } ${
              isLoadingPreview || isDownloadingFull
                ? "pointer-events-none opacity-75"
                : ""
            }`}
          >
            {selectedFile ? (
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-2 rounded-lg border border-[#E0E0DA] bg-[#FAFAF8] px-3.5 py-2">
                  <FileText className="h-4 w-4 text-[#17483A]" />
                  <span className="max-w-[240px] truncate font-mono text-xs font-semibold text-[#16181A]">
                    {selectedFile.name}
                  </span>
                  <span className="font-mono text-[11px] text-[#5F6468]">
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
                    className="inline-flex h-10 items-center gap-1.5 rounded-[9px] bg-[#17483A] px-4 text-sm font-semibold text-white transition hover:bg-[#113A2E]"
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
                    className="inline-flex h-10 items-center gap-1 rounded-[9px] border border-[#E0E0DA] bg-white px-3 text-sm font-medium text-[#55595E] transition hover:text-[#16181A]"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span className="inline-flex h-[52px] items-center justify-center gap-2.5 rounded-full bg-[#17483A] px-8 text-base font-semibold text-white shadow-[0_1px_2px_rgba(16,24,20,0.14),inset_0_1px_0_rgba(255,255,255,0.14)] transition group-hover:bg-[#113A2E]">
                  <Upload className="h-[18px] w-[18px]" aria-hidden="true" />
                  Choose a PDF
                </span>
                <p className="text-sm text-[#5F6468]">
                  or drop it here. See up to 5 products free, any PDF up to 25 MB.
                </p>
              </>
            )}
          </div>

          {/* No PDF at hand: run a real extraction on a fictional sample */}
          {!selectedFile && (
            <p style={enterAfter(580)} className="enter mt-3.5 text-center text-sm text-[#5F6468]">
              No PDF handy?{" "}
              <button
                type="button"
                onClick={() => void handleTrySample()}
                disabled={isLoadingSample}
                className="font-semibold text-[#17483A] underline decoration-[#17483A]/35 underline-offset-[3px] transition hover:decoration-[#17483A] disabled:opacity-60"
              >
                {isLoadingSample ? "Loading sample…" : "Try a sample line sheet"}
              </button>{" "}
              <a
                href={SAMPLE_PDF_URL}
                target="_blank"
                rel="noopener"
                className="text-[#5F6468] underline decoration-[#5F6468]/30 underline-offset-[3px] hover:text-[#16181A]"
              >
                (view the PDF)
              </a>
            </p>
          )}

          {/* Price line + pricing rules toggle */}
          <div style={enterAfter(640)} className="enter mx-auto mt-5 flex max-w-[560px] flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13.5px] text-[#5F6468]">
            <span>
              <span className="font-semibold text-[#16181A] tabular-nums">$5.99</span> per
              file, no subscription
            </span>
            <span aria-hidden="true" className="hidden text-[#C9CAC3] sm:inline">·</span>
            <a
              href="/refund"
              className="underline decoration-[#5F6468]/30 underline-offset-[3px] hover:text-[#16181A]"
            >
              14-day refund
            </a>
            <span aria-hidden="true" className="hidden text-[#C9CAC3] sm:inline">·</span>
            <button
              type="button"
              onClick={() => setShowMarkupControls((prev) => !prev)}
              aria-expanded={showMarkupControls}
              className="inline-flex items-center gap-1.5 font-medium text-[#474C50] underline decoration-[#5F6468]/30 underline-offset-[3px] transition hover:text-[#17483A]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Pricing rules: {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}x,{" "}
              {roundingLabel}
            </button>
          </div>

          {/* Collapsible Merchandising Rules */}
          {showMarkupControls && (
            <div className="mx-auto mt-4 max-w-[640px] text-left">{renderMerchandisingControls()}</div>
          )}

        {/* Once a file is in, the demo has done its job: results sit right under the dropzone */}
        {!selectedFile && !previewData && !unlockedCatalog && (
          <div style={enterAfter(760)} className="enter mt-14 sm:mt-16">
            <HeroDemo />
          </div>
        )}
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
        <div className="flex items-start gap-3 rounded-lg border border-[#17483A]/30 bg-[#EEF5F1] p-4 text-sm text-[#113A2E]">
          <Check className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#17483A]" />
          <div className="flex-1">
            <p className="font-semibold">
              {downloadSummary.platform === "woocommerce"
                ? "Your WooCommerce CSV has been downloaded."
                : "Your Shopify CSV has been downloaded."}
            </p>
            <p className="mt-0.5 text-xs text-[#17483A]">
              <span className="font-mono font-semibold">
                {downloadSummary.fileName}
              </span>{" "}
              — {downloadSummary.productCount} products (
              {downloadSummary.variantCount} variant rows)
            </p>
            <p className="mt-1 text-xs text-[#3E6253]">
              You can edit any title, SKU, option, or price in the unlocked
              table below and re-download as many times as you like.
            </p>
          </div>
        </div>
      )}

      {/* Loading State (Preview or Full Multi-Chunk Extraction) */}
      {(isLoadingPreview || isDownloadingFull) && (
        <div className="rounded-xl border border-[#DADBD5] bg-[#FFFFFF] px-6 py-10 text-center">
          <Loader2 className="mx-auto mb-3.5 h-6 w-6 animate-spin text-[#17483A]" />
          <p className="font-editorial text-xl font-semibold text-[#16181A]">
            {isDownloadingFull
              ? extractionProgress ||
                "Extracting full catalog and unlocking inline editor…"
              : "Reading your catalog and grouping variants…"}
          </p>
          <p className="mt-1.5 text-xs text-[#5F6468]">
            Matching colors &amp; sizes, preserving leading-zero SKUs, and
            checking tiered wholesale prices.
          </p>
          {isDownloadingFull && (
            <p className="mt-3 text-xs font-medium text-[#16181A]">
              Large or dense files can take a few minutes. Keep this tab open.
            </p>
          )}
        </div>
      )}

      {/* Banner to switch back if user is previewing a new PDF while a paid session is saved */}
      {!unlockedCatalog && savedBackupSession && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#17483A]/30 bg-[#EEF5F1] px-4 py-3 text-xs text-[#113A2E]">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 shrink-0 text-[#17483A]" />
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
            className="rounded-md bg-[#17483A] px-3 py-1.5 font-semibold text-[#FFFFFF] transition hover:bg-[#113A2E]"
          >
            Reopen your unlocked editor
          </button>
        </div>
      )}

      {/* UNLOCKED FULL INLINE SPREADSHEET EDITOR */}
      {unlockedCatalog && !isDownloadingFull && unlockedFileName && (
        <section className="overflow-hidden rounded-xl border border-[#17483A]/35 bg-[#FFFFFF] shadow-[0_16px_40px_-22px_rgba(25,24,21,0.24)]">
          {/* Unlocked Editor Top Toolbar */}
          <div className="flex flex-col gap-4 border-b border-[#E6E6E1] bg-[#F7F7F5] px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded bg-[#17483A] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#FFFFFF]">
                    <PencilLine className="h-3 w-3" />
                    Unlocked, edits saved in this browser
                  </span>
                  <h3 className="font-editorial text-xl font-semibold text-[#16181A]">
                    {unlockedCatalog.products.length} Products ·{" "}
                    {unlockedCatalog.products.reduce(
                      (acc, p) => acc + p.variants.length,
                      0
                    )}{" "}
                    Variant Rows
                  </h3>
                  <span className="font-mono text-[11px] text-[#5F6468]">
                    ({unlockedFileName})
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#55595E]">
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
                      className="inline-flex items-center gap-1 rounded border border-[#DADBD5] bg-white px-2 py-0.5 font-mono text-[10.5px] text-[#17483A] hover:border-[#17483A]"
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
                    className="font-mono text-[10.5px] text-[#7D8286] underline hover:text-[#7E2B27]"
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
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#17483A] px-4 py-2.5 text-xs font-semibold text-[#FFFFFF] shadow-2xs transition hover:bg-[#113A2E]"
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
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#17483A] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#17483A] transition hover:bg-[#EEF5F1]"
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
                <tr className="border-b border-[#E6E6E1] bg-[#F0F0EC]/80 font-mono text-[10.5px] uppercase tracking-wider text-[#55595E]">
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
              <tbody className="divide-y divide-[#EEEEEA]">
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
                            ? "border-t border-[#E0E0DA] bg-[#FFFFFF]"
                            : "bg-[#FCFCFB]"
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
                                className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold text-[#16181A] transition hover:border-[#DADBD5] focus:border-[#17483A] focus:bg-white focus:outline-none"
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
                                  className="w-1/2 rounded border border-[#E8E8E3] bg-[#F9F9F7] px-1.5 py-0.5 text-[11px] text-[#55595E] focus:border-[#17483A] focus:bg-white focus:outline-none disabled:opacity-60"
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
                                  className="w-1/2 rounded border border-[#E8E8E3] bg-[#F9F9F7] px-1.5 py-0.5 text-[11px] text-[#17483A] focus:border-[#17483A] focus:bg-white focus:outline-none"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="border-l-2 border-[#E0E0DA] py-1 pl-3 font-mono text-[11px] text-[#7D8286]">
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
                              className="w-full rounded border border-[#E8E8E3] bg-white px-2 py-1 text-xs text-[#16181A] focus:border-[#17483A] focus:outline-none"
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
                                className="w-full rounded border border-[#E8E8E3] bg-white px-2 py-1 text-xs text-[#16181A] focus:border-[#17483A] focus:outline-none"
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
                              className="w-full rounded border border-[#E8E8E3] bg-white px-2 py-1 text-xs text-[#16181A] focus:border-[#17483A] focus:outline-none"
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
                              className="w-full rounded border border-[#E8E8E3] bg-[#F9F9F7] px-2 py-0.5 text-[10.5px] text-[#5F6468] focus:border-[#17483A] focus:bg-white focus:outline-none"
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
                            className="w-24 rounded border border-[#E8E8E3] bg-white px-2 py-1 text-right text-xs text-[#474C50] focus:border-[#17483A] focus:outline-none"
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
                                className={`w-24 rounded border px-2 py-1 text-right text-xs font-semibold focus:border-[#17483A] focus:outline-none ${
                                  pricing.isCustomOverride
                                    ? "border-[#7E2B27]/50 bg-[#FDF8F6] text-[#7E2B27]"
                                    : "border-[#E8E8E3] bg-white text-[#16181A]"
                                }`}
                              />
                            </div>
                            {pricing.compareAtPrice !== null && (
                              <span className="text-[10px] text-[#6A6F73] line-through">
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
                            className="rounded p-1 text-[#8C9094] transition hover:bg-[#FDF3F0] hover:text-[#B8532A]"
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
          <section className="overflow-hidden rounded-xl border border-[#DADBD5] bg-[#FFFFFF] shadow-[0_14px_34px_-22px_rgba(25,24,21,0.22)]">
            {/* Table Top Bar */}
            <div className="flex flex-col gap-3 border-b border-[#E6E6E1] bg-[#F7F7F5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-editorial text-xl font-semibold text-[#17483A]">
                    Free preview: {previewData.stats.productCount} of{" "}
                    {previewData.stats.totalDetected ??
                      previewData.stats.productCount}
                    {previewData.stats.hasMoreBeyondSample ? "+" : ""} products
                  </h3>
                  <span className="rounded border border-[#DADBD5] bg-white px-2 py-0.5 text-[12px] font-medium text-[#474C50]">
                    {isSampleFile ? "Sample, " : ""}
                    {previewData.stats.variantCount} rows shown
                  </span>
                </div>
                {isSampleFile && (
                  <p className="mt-1 text-xs text-[#7E2B27]">
                    This is a fictional sample. Upload your own supplier PDF to
                    get a full CSV.
                  </p>
                )}
                <p className="mt-0.5 font-mono text-[11px] text-[#5F6468]">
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
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2DD] bg-white px-3 py-2 text-xs font-medium text-[#3D4246] transition hover:border-[#17483A]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Pricing &amp; Tag Rules
                </button>

                <button
                  type="button"
                  onClick={() => void handleDownloadCtaClick()}
                  disabled={isDownloadingFull || isOpeningCheckout}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-[#17483A] px-4 py-2 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#113A2E] disabled:cursor-not-allowed disabled:opacity-60"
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
                        : hasPaidPending
                          ? "Finish your paid unlock"
                          : "Unlock & Edit Full CSV ($5.99)"}
                    </>
                  )}
                </button>
              </div>
            </div>

            {showMarkupControls && (
              <div className="border-b border-[#E6E6E1] bg-[#F7F7F5]/50 px-5 py-3.5 sm:px-6">
                {renderMerchandisingControls()}
              </div>
            )}

            {/* Data Table */}
            {previewData.products.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#5F6468]">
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
                    <tr className="border-b border-[#E6E6E1] bg-[#F0F0EC]/70 font-mono text-[11px] uppercase tracking-wider text-[#55595E]">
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
                  <tbody className="divide-y divide-[#EEEEEA]">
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
                            className={`transition hover:bg-[#F7F7F5]/80 ${
                              isFirst
                                ? "border-t border-[#E0E0DA] bg-[#FFFFFF]"
                                : "bg-[#FCFCFB]"
                            }`}
                          >
                            <td className="max-w-xs px-6 py-3.5 align-top">
                              {isFirst ? (
                                <div>
                                  <p className="font-semibold text-[#16181A]">
                                    {product.title}
                                  </p>
                                  <p className="mt-0.5 font-mono text-[11px] text-[#6A6F73]">
                                    /{product.handle}
                                  </p>
                                  {(displayVendor || product.productType) && (
                                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                                      {displayVendor && (
                                        <span className="text-[#5F6468]">
                                          {displayVendor}
                                        </span>
                                      )}
                                      {displayVendor && product.productType && (
                                        <span className="text-[#C9CBC5]">
                                          ·
                                        </span>
                                      )}
                                      {product.productType && (
                                        <span className="font-medium text-[#17483A]">
                                          {product.productType}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="border-l-2 border-[#E0E0DA] pl-3 font-mono text-[11px] text-[#7D8286]">
                                  /{product.handle}
                                </div>
                              )}
                            </td>

                            <td className="px-4 py-3.5 align-top">
                              {isSingleDefault ? (
                                <span className="inline-block rounded bg-[#F0F0EC] px-2 py-0.5 font-mono text-[11px] text-[#575B60]">
                                  Default Title
                                </span>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  {variant.option1Value && (
                                    <span className="inline-flex items-center gap-1 rounded border border-[#E6E6E1] bg-white px-2 py-0.5 text-xs text-[#16181A]">
                                      {variant.option1Name && (
                                        <span className="text-[#7D8286]">
                                          {variant.option1Name}:
                                        </span>
                                      )}
                                      {variant.option1Value}
                                    </span>
                                  )}
                                  {variant.option2Value && (
                                    <span className="inline-flex items-center gap-1 rounded border border-[#E6E6E1] bg-white px-2 py-0.5 text-xs text-[#16181A]">
                                      {variant.option2Name && (
                                        <span className="text-[#7D8286]">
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
                              <p className="font-medium text-[#16181A]">
                                {variant.sku || "—"}
                              </p>
                              {variant.barcode && (
                                <p className="mt-0.5 text-[11px] text-[#7D8286]">
                                  {variant.barcode}
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-3.5 text-right align-top font-mono text-xs text-[#5F6468] tabular-nums">
                              {formatPrice(
                                variant.wholesalePrice,
                                activeCurrency
                              )}
                            </td>

                            <td className="px-4 py-3.5 text-right align-top tabular-nums">
                              <div className="inline-flex flex-col items-end">
                                <span className="font-mono text-sm font-semibold text-[#16181A]">
                                  {formatPrice(pricing.price, activeCurrency)}
                                </span>
                                {pricing.compareAtPrice !== null ? (
                                  <span className="mt-0.5 font-mono text-[10px] text-[#6A6F73] line-through">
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
                                <span className="font-editorial text-xs text-[#5F6468]">
                                  Draft
                                </span>
                              ) : (
                                <span className="text-xs text-[#DADBD5]">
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
            <div className="relative border-t border-[#E6E6E1] bg-[#FAF8F4]">
              <div
                aria-hidden="true"
                className="pointer-events-none select-none divide-y divide-[#E8E8E3] px-6 py-2 opacity-50 blur-[4px]"
              >
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="grid grid-cols-6 items-center gap-4 py-4 text-sm text-[#474C50]"
                  >
                    <div className="col-span-2">
                      <p className="font-semibold">
                        Catalog Product Line Item #{row + 5}
                      </p>
                      <p className="font-mono text-xs text-[#7D8286]">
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

              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-[#FAF8F4] via-[#FAF8F4]/90 to-transparent p-4">
                <div className="w-full max-w-lg rounded-xl border border-[#DADBD5] bg-[#FFFFFF] p-6 shadow-md">
                  <div>
                    <p className="text-[13px] font-medium text-[#7E2B27]">
                      {previewData.stats.lockedCount &&
                      previewData.stats.lockedCount > 0
                        ? `${previewData.stats.lockedCount}${
                            previewData.stats.hasMoreBeyondSample ? "+" : ""
                          } more products locked`
                        : "Full catalog export and inline editor"}
                    </p>
                    <h4 className="font-editorial mt-0.5 text-xl font-semibold text-[#16181A]">
                      Unlock all products, edit inline &amp; export CSV
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#5F6468]">
                      One-time $5.99 payment unlocks the{" "}
                      <strong className="font-semibold text-[#16181A]">
                        interactive spreadsheet editor
                      </strong>{" "}
                      with unlimited Shopify &amp; WooCommerce CSV re-downloads in this browser.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDownloadCtaClick()}
                    disabled={isDownloadingFull || isOpeningCheckout}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#17483A] px-5 py-3 text-sm font-semibold text-[#FFFFFF] transition hover:bg-[#113A2E] disabled:cursor-not-allowed disabled:opacity-60"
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
                            : hasPaidPending
                              ? "Finish your paid unlock (no new charge)"
                              : "Unlock Full Editor & CSV — $5.99 One-Time"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  {!isPaymentLive && (
                    <label
                      htmlFor="mvp-bypass-toggle"
                      className="mt-3 flex cursor-pointer items-center justify-center gap-2 text-xs text-[#5F6468] hover:text-[#16181A]"
                    >
                      <input
                        id="mvp-bypass-toggle"
                        type="checkbox"
                        checked={bypassPaymentForTest}
                        onChange={(e) =>
                          setBypassPaymentForTest(e.target.checked)
                        }
                        className="h-3.5 w-3.5 rounded border-[#C9CBC5] accent-[#17483A]"
                      />
                      <span>
                        MVP test mode: skip checkout modal and unlock editor
                        directly
                      </span>
                    </label>
                  )}

                  {/* 24h Cross-Device Recovery Code Option */}
                  <div className="mt-3 border-t border-[#EEEEEA] pt-2.5 text-center">
                    {!showRecoveryInput ? (
                      <button
                        type="button"
                        onClick={() => setShowRecoveryInput(true)}
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5F6468] transition hover:text-[#17483A]"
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
                          className="flex-1 rounded border border-[#DADBD5] bg-white px-2.5 py-1.5 font-mono text-xs text-[#16181A] outline-none focus:border-[#17483A]"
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
                          className="rounded bg-[#17483A] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#113A2E] disabled:opacity-50"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#16181A]/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DADBD5] bg-[#FFFFFF] p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E8E8E3] pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#17483A]">
                  Order Summary · Test Checkout
                </p>
                <h3
                  id="checkout-modal-title"
                  className="font-editorial mt-0.5 text-lg font-semibold text-[#16181A]"
                >
                  Full Catalog Unlock &amp; Inline Editor
                </h3>
              </div>
              <button
                type="button"
                disabled={isDownloadingFull}
                onClick={() => setIsCheckoutModalOpen(false)}
                className="rounded p-1 text-[#5F6468] hover:bg-[#F0F0EC] hover:text-[#16181A] disabled:opacity-50"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[#5F6468]">File</dt>
                <dd className="max-w-[210px] truncate font-mono text-xs font-medium text-[#16181A]">
                  {selectedFile?.name}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5F6468]">Pricing rule</dt>
                <dd className="font-mono text-xs font-medium text-[#16181A]">
                  {markupMultiplier.toFixed(2).replace(/\.00$/, ".0")}x ·{" "}
                  {roundingLabel}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#5F6468]">Includes</dt>
                <dd className="font-mono text-xs text-[#16181A]">
                  Inline Editor + Shopify &amp; Woo CSV
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-dashed border-[#E3E3DD] pt-3">
                <dt className="font-semibold text-[#16181A]">
                  Total (one-time, no subscription)
                </dt>
                <dd className="font-mono text-lg font-bold text-[#17483A]">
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
                className="flex-1 rounded-md border border-[#DADBD5] bg-white px-4 py-2.5 text-xs font-medium text-[#474C50] hover:border-[#16181A]/40 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDownloadingFull}
                onClick={() => void triggerFullCatalogUnlock(undefined, "test")}
                className="inline-flex flex-[2] items-center justify-center gap-2 rounded-md bg-[#17483A] px-4 py-2.5 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#113A2E] disabled:cursor-not-allowed disabled:opacity-60"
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
