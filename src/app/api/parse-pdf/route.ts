import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import {
  CatalogExtractionSchema,
  type CatalogExtraction,
  type ProductData,
} from "@/lib/schema";
import { buildUserPrompt, SYSTEM_PROMPT, type ParseMode } from "@/lib/prompt";
import { convertToShopifyCsv } from "@/lib/toShopifyCsv";
import { sliceFirstPages, splitPdfIntoChunks } from "@/lib/splitPdf";

export const maxDuration = 60;

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4MB MVP limit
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
  // PDF files begin with "%PDF-" (0x25 0x50 0x44 0x46 0x2D)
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

/**
 * Merges ordered chunk extractions into a single CatalogExtraction.
 * If the same product handle spans across a chunk boundary, its variants
 * are merged onto the existing parent product.
 */
function mergeCatalogExtractions(
  extractions: CatalogExtraction[]
): CatalogExtraction {
  const currency =
    extractions.find((e) => e.currency && e.currency.trim().length > 0)
      ?.currency || "USD";

  const mergedProducts: ProductData[] = [];
  const productByHandle = new Map<string, ProductData>();

  for (const extraction of extractions) {
    for (const product of extraction.products) {
      const normalizedHandle = product.handle.trim().toLowerCase();
      const existing = productByHandle.get(normalizedHandle);

      if (existing) {
        existing.variants = [...existing.variants, ...product.variants];
      } else {
        const cloned: ProductData = {
          ...product,
          variants: [...product.variants],
        };
        productByHandle.set(normalizedHandle, cloned);
        mergedProducts.push(cloned);
      }
    }
  }

  return {
    currency,
    products: mergedProducts,
  };
}

export async function POST(request: Request) {
  try {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return NextResponse.json(
        {
          error:
            "서버에 GOOGLE_GENERATIVE_AI_API_KEY 환경변수가 설정되지 않았습니다. .env.local 파일을 확인해 주세요.",
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const modeEntry = formData.get("mode");
    const markupEntry = formData.get("markupMultiplier");

    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "PDF 파일을 업로드해 주세요." },
        { status: 400 }
      );
    }

    const isPdfMime = fileEntry.type === "application/pdf";
    const isPdfExt = fileEntry.name.toLowerCase().endsWith(".pdf");
    if (!isPdfMime && !isPdfExt) {
      return NextResponse.json(
        { error: "PDF 형식(.pdf)의 파일만 지원합니다." },
        { status: 400 }
      );
    }

    if (fileEntry.size === 0) {
      return NextResponse.json(
        { error: "비어 있는 파일입니다. 올바른 PDF 카탈로그를 업로드해 주세요." },
        { status: 400 }
      );
    }

    if (fileEntry.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          error:
            "MVP 단계에서는 4MB 이하의 PDF 파일만 지원합니다. 파일 크기를 줄이거나 페이지를 분할해 주세요.",
        },
        { status: 413 }
      );
    }

    const mode: ParseMode = modeEntry === "full" ? "full" : "preview";

    const parsedMarkup =
      typeof markupEntry === "string" && markupEntry.trim() !== ""
        ? Number(markupEntry)
        : 2.0;

    if (!Number.isFinite(parsedMarkup) || parsedMarkup <= 0 || parsedMarkup > 100) {
      return NextResponse.json(
        { error: "마진 배수는 0보다 크고 100 이하의 숫자여야 합니다." },
        { status: 400 }
      );
    }

    const pdfBytes = new Uint8Array(await fileEntry.arrayBuffer());

    if (!isPdfMagicHeader(pdfBytes)) {
      return NextResponse.json(
        { error: "유효한 PDF 파일이 아닙니다. 파일 형식을 확인해 주세요." },
        { status: 400 }
      );
    }

    const modelId = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (mode === "preview") {
      const previewBytes = await sliceFirstPages(pdfBytes, PAGES_PER_CHUNK);
      const extracted = await extractChunk(
        previewBytes,
        fileEntry.name,
        "preview",
        modelId
      );

      const previewProducts = extracted.products.slice(0, 5);
      const variantCount = previewProducts.reduce(
        (acc, p) => acc + p.variants.length,
        0
      );

      return NextResponse.json({
        currency: extracted.currency || "USD",
        products: previewProducts,
        markupMultiplier: parsedMarkup,
        fileName: fileEntry.name,
        stats: {
          productCount: previewProducts.length,
          variantCount,
        },
      });
    }

    // Full mode: split into 10-page chunks and extract in parallel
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

    const csv = convertToShopifyCsv(merged, {
      markupMultiplier: parsedMarkup,
      status: "draft",
    });

    const variantCount = merged.products.reduce(
      (acc, p) => acc + p.variants.length,
      0
    );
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
        : "PDF 분석 중 알 수 없는 오류가 발생했습니다.";

    return NextResponse.json(
      {
        error: "PDF 데이터를 추출하는 중 오류가 발생했습니다.",
        details: message,
      },
      { status: 500 }
    );
  }
}
