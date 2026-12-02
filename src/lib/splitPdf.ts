import { PDFDocument } from "pdf-lib";

export interface PdfChunkResult {
  chunks: Uint8Array[];
  totalPages: number;
}

/**
 * Splits a PDF buffer into chunks of `pagesPerChunk` pages.
 * If the PDF has `<= pagesPerChunk` pages (or cannot be parsed by pdf-lib),
 * returns the original bytes as a single chunk with zero overhead.
 */
export async function splitPdfIntoChunks(
  pdfBytes: Uint8Array,
  pagesPerChunk = 10
): Promise<PdfChunkResult> {
  try {
    const srcDoc = await PDFDocument.load(pdfBytes, {
      ignoreEncryption: true,
    });
    const totalPages = srcDoc.getPageCount();

    if (totalPages <= pagesPerChunk) {
      return { chunks: [pdfBytes], totalPages };
    }

    const chunks: Uint8Array[] = [];
    for (let start = 0; start < totalPages; start += pagesPerChunk) {
      const end = Math.min(start + pagesPerChunk, totalPages);
      const pageIndices = Array.from(
        { length: end - start },
        (_, idx) => start + idx
      );

      const chunkDoc = await PDFDocument.create();
      const copiedPages = await chunkDoc.copyPages(srcDoc, pageIndices);
      copiedPages.forEach((page) => chunkDoc.addPage(page));

      const chunkBytes = await chunkDoc.save();
      chunks.push(chunkBytes);
    }

    return { chunks, totalPages };
  } catch (err) {
    console.warn("[splitPdf] Fallback to single chunk:", err);
    return { chunks: [pdfBytes], totalPages: 0 };
  }
}

export interface PreviewSliceResult {
  bytes: Uint8Array;
  totalPages: number;
  wasTruncated: boolean;
}

/**
 * Slices only the first `maxPages` pages for preview mode so large catalogs
 * do not waste input tokens on pages that will not be shown in preview.
 */
export async function sliceFirstPages(
  pdfBytes: Uint8Array,
  maxPages = 10
): Promise<PreviewSliceResult> {
  try {
    const srcDoc = await PDFDocument.load(pdfBytes, {
      ignoreEncryption: true,
    });
    const totalPages = srcDoc.getPageCount();

    if (totalPages <= maxPages) {
      return { bytes: pdfBytes, totalPages, wasTruncated: false };
    }

    const pageIndices = Array.from({ length: maxPages }, (_, idx) => idx);
    const previewDoc = await PDFDocument.create();
    const copiedPages = await previewDoc.copyPages(srcDoc, pageIndices);
    copiedPages.forEach((page) => previewDoc.addPage(page));

    return {
      bytes: await previewDoc.save(),
      totalPages,
      wasTruncated: true,
    };
  } catch (err) {
    console.warn("[sliceFirstPages] Fallback to full PDF:", err);
    return { bytes: pdfBytes, totalPages: 0, wasTruncated: false };
  }
}
