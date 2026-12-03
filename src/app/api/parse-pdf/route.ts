import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import {
  CatalogExtractionSchema,
  type CatalogExtraction,
} from "@/lib/schema";
import { buildUserPrompt, SYSTEM_PROMPT, type ParseMode } from "@/lib/prompt";
import { convertToShopifyCsv } from "@/lib/toShopifyCsv";
import { sliceFirstPages, splitPdfIntoChunks } from "@/lib/splitPdf";
import { mergeCatalogExtractions } from "@/lib/mergeCatalogs";
import { isPolarConfigured, verifyPolarCheckout } from "@/lib/polar";

export const maxDuration = 60;

// Per-HTTP-request payload guard (large files up to 25MB are pre-chunked client-side into <3.6MB slices)
const MAX_SINGLE_REQUEST_BYTES = Math.floor(4.3 * 1024 * 1024);
const PAGES_PER_CHUNK = 10;
const MAX_CONCURRENCY = 4;

function sanitizeDownloadFilename(originalName: string): string {
  const base = originalName.replace(/\.pdf$/i, "");
  const safe = base
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return safe || "shopify-catalog";
}

function isPdfMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

async function extractChunk(
  chunkBytes: Uint8Array,
  fileName: string,
  mode: ParseMode,
  modelId: string
): Promise<CatalogExtraction> {
  const { object } = await generateObject({
    model: google(modelId),
    schema: CatalogExtractionSchema,
    temperature: 0,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "file",
            data: chunkBytes,
            mediaType: "application/pdf",
            filename: fileName,
          },
          {
            type: "text",
            text: buildUserPrompt(mode),
          },
        ],
      },
    ],
  });

  return object;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(items[current], current);
    }
  }

  const workerCount = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}

export async function POST(request: Request) {
  try {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return NextResponse.json(
        {
          error:
            "Server configuration error: GOOGLE_GENERATIVE_AI_API_KEY is not set.",
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const modeEntry = formData.get("mode");
    const markupEntry = formData.get("markupMultiplier");
    const responseFormatEntry = formData.get("responseFormat");
    const wasClientSlicedEntry = formData.get("wasClientSliced");
    const wasClientChunkedEntry = formData.get("wasClientChunked");
    const originalFileNameEntry = formData.get("originalFileName");

    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a PDF file." },
        { status: 400 }
      );
    }

    const isPdfMime = fileEntry.type === "application/pdf";
    const isPdfExt = fileEntry.name.toLowerCase().endsWith(".pdf");
    if (!isPdfMime && !isPdfExt) {
      return NextResponse.json(
        { error: "Only PDF files (.pdf) are supported." },
        { status: 400 }
      );
    }

    if (fileEntry.size === 0) {
      return NextResponse.json(
        {
          error:
            "The uploaded file is empty. Please upload a valid PDF catalog.",
        },
        { status: 400 }
      );
    }

    if (fileEntry.size > MAX_SINGLE_REQUEST_BYTES) {
      return NextResponse.json(
        {
          error:
            "Chunk payload exceeded server limit. Please compress your PDF and try again.",
        },
        { status: 413 }
      );
    }

    const mode: ParseMode = modeEntry === "full" ? "full" : "preview";
    const responseFormat = responseFormatEntry === "json" ? "json" : "csv";

    const parsedMarkup =
      typeof markupEntry === "string" && markupEntry.trim() !== ""
        ? Number(markupEntry)
        : 2.0;

    if (
      !Number.isFinite(parsedMarkup) ||
      parsedMarkup <= 0 ||
      parsedMarkup > 100
    ) {
      return NextResponse.json(
        { error: "Markup multiplier must be a number between 0.1 and 100." },
        { status: 400 }
      );
    }

    const pdfBytes = new Uint8Array(await fileEntry.arrayBuffer());

    if (!isPdfMagicHeader(pdfBytes)) {
      return NextResponse.json(
        {
          error:
            "Invalid PDF file format. Please check your file and try again.",
        },
        { status: 400 }
      );
    }

    const modelId = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (mode === "preview") {
      const previewSlice = await sliceFirstPages(pdfBytes, PAGES_PER_CHUNK);
      const extracted = await extractChunk(
        previewSlice.bytes,
        fileEntry.name,
        "preview",
        modelId
      );

      const totalDetected = extracted.products.length;
      const previewLimit =
        totalDetected <= 1
          ? totalDetected
          : Math.max(1, Math.min(5, Math.round(totalDetected * 0.3)));

      const previewProducts = extracted.products.slice(0, previewLimit);
      const variantCount = previewProducts.reduce(
        (acc, p) => acc + p.variants.length,
        0
      );
      const lockedCount = Math.max(0, totalDetected - previewProducts.length);
      const hasMoreBeyondSample =
        wasClientSlicedEntry === "true" ||
        previewSlice.wasTruncated ||
        totalDetected >= 15;

      return NextResponse.json({
        currency: extracted.currency || "USD",
        products: previewProducts,
        markupMultiplier: parsedMarkup,
        fileName: fileEntry.name,
        stats: {
          productCount: previewProducts.length,
          variantCount,
          totalDetected,
          lockedCount,
          hasMoreBeyondSample,
        },
      });
    }

    // Full mode: verify Polar payment when configured
    if (isPolarConfigured()) {
      const checkoutIdEntry = formData.get("checkoutId");
      if (typeof checkoutIdEntry !== "string" || !checkoutIdEntry.trim()) {
        return NextResponse.json(
          { error: "Payment verification required before full CSV export." },
          { status: 402 }
        );
      }

      const serverChunkSha256 = crypto
        .createHash("sha256")
        .update(pdfBytes)
        .digest("hex");

      const verification = await verifyPolarCheckout(checkoutIdEntry, {
        serverChunkSha256,
        wasClientChunked: wasClientChunkedEntry === "true",
        originalFileName:
          typeof originalFileNameEntry === "string"
            ? originalFileNameEntry
            : fileEntry.name,
      });
      if (!verification.valid) {
        return NextResponse.json(
          {
            error:
              verification.reason || "Could not verify your Polar payment.",
          },
          { status: 402 }
        );
      }
    }

    const { chunks } = await splitPdfIntoChunks(pdfBytes, PAGES_PER_CHUNK);

    const chunkResults = await mapWithConcurrency(
      chunks,
      MAX_CONCURRENCY,
      (chunkBytes, idx) =>
        extractChunk(
          chunkBytes,
          chunks.length > 1
            ? `${fileEntry.name} (part ${idx + 1}/${chunks.length})`
            : fileEntry.name,
          "full",
          modelId
        )
    );

    const merged = mergeCatalogExtractions(chunkResults);
    const variantCount = merged.products.reduce(
      (acc, p) => acc + p.variants.length,
      0
    );

    if (responseFormat === "json") {
      return NextResponse.json({
        currency: merged.currency || "USD",
        products: merged.products,
        stats: {
          productCount: merged.products.length,
          variantCount,
          chunkCount: chunks.length,
        },
      });
    }

    const csv = convertToShopifyCsv(merged, {
      markupMultiplier: parsedMarkup,
      status: "draft",
    });

    const downloadName = `${sanitizeDownloadFilename(fileEntry.name)}-shopify.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${downloadName}"`,
        "Cache-Control": "no-store",
        "X-Product-Count": String(merged.products.length),
        "X-Variant-Count": String(variantCount),
        "X-Chunk-Count": String(chunks.length),
      },
    });
  } catch (error: unknown) {
    console.error("[parse-pdf] Extraction error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "An unknown error occurred while parsing the PDF.";

    return NextResponse.json(
      {
        error: "Failed to extract product data from the PDF.",
        details: message,
      },
      { status: 500 }
    );
  }
}
