import { PDFDocument } from "pdf-lib";

export const MAX_CLIENT_PDF_BYTES = 25 * 1024 * 1024; // 25 MB user upload limit
const SAFE_CHUNK_BYTES = Math.floor(3.6 * 1024 * 1024); // < 4.5 MB Vercel serverless limit

function toPdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: "application/pdf" });
}

async function extractPageRangeBytes(
  srcDoc: PDFDocument,
  pageIndices: number[]
): Promise<Uint8Array> {
  // updateMetadata: false keeps output byte-identical across runs (no
  // creation/modification timestamps). Paid unlocks are bound to these chunk
  // hashes, so a recovery re-upload must reproduce exactly the same bytes.
  const subDoc = await PDFDocument.create({ updateMetadata: false });
  const copied = await subDoc.copyPages(srcDoc, pageIndices);
  copied.forEach((p) => subDoc.addPage(p));
  return await subDoc.save();
}

export interface PreparedPreviewUpload {
  blob: Blob;
  totalPages: number;
  wasClientSliced: boolean;
}

/**
 * Prepares a safe <3.6MB PDF slice for free preview mode, even if the user
 * drops a heavy 25MB wholesale lookbook PDF.
 */
export async function preparePreviewUpload(
  file: File
): Promise<PreparedPreviewUpload> {
  if (file.size <= SAFE_CHUNK_BYTES) {
    return {
      blob: file,
      totalPages: 0,
      wasClientSliced: false,
    };
  }

  const buffer = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();

  const candidateCounts = [8, 5, 3, 2, 1];
  for (const count of candidateCounts) {
    const take = Math.min(count, totalPages);
    const indices = Array.from({ length: take }, (_, i) => i);
    const sliceBytes = await extractPageRangeBytes(srcDoc, indices);

    if (sliceBytes.byteLength <= SAFE_CHUNK_BYTES) {
      return {
        blob: toPdfBlob(sliceBytes),
        totalPages,
        wasClientSliced: take < totalPages,
      };
    }
  }

  throw new Error(
    "Page 1 of this PDF alone exceeds 3.6 MB due to uncompressed high-resolution images. Please compress the PDF slightly and try again."
  );
}

export interface PreparedFullChunks {
  blobs: Blob[];
  pageRanges: string[];
  totalPages: number;
}

/**
 * Splits a large PDF (up to 25MB / dozens of pages) in the browser into safe
 * chunks where every chunk is <= `maxPagesPerChunk` AND <= 3.6 MB.
 */
export async function prepareFullUploadChunks(
  file: File,
  maxPagesPerChunk = 8
): Promise<PreparedFullChunks> {
  const buffer = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();

  if (file.size <= SAFE_CHUNK_BYTES && totalPages <= maxPagesPerChunk) {
    return {
      blobs: [file],
      pageRanges: [`1–${totalPages}`],
      totalPages,
    };
  }

  const blobs: Blob[] = [];
  const pageRanges: string[] = [];

  async function splitRangeSafely(indices: number[]): Promise<void> {
    const bytes = await extractPageRangeBytes(srcDoc, indices);
    if (bytes.byteLength <= SAFE_CHUNK_BYTES) {
      blobs.push(toPdfBlob(bytes));
      const first = indices[0] + 1;
      const last = indices[indices.length - 1] + 1;
      pageRanges.push(first === last ? `${first}` : `${first}–${last}`);
      return;
    }

    if (indices.length === 1) {
      throw new Error(
        `Page ${indices[0] + 1} alone exceeds 3.6 MB due to uncompressed imagery. Please compress the PDF and retry.`
      );
    }

    const mid = Math.ceil(indices.length / 2);
    await splitRangeSafely(indices.slice(0, mid));
    await splitRangeSafely(indices.slice(mid));
  }

  for (let start = 0; start < totalPages; start += maxPagesPerChunk) {
    const end = Math.min(start + maxPagesPerChunk, totalPages);
    const range = Array.from({ length: end - start }, (_, i) => start + i);
    await splitRangeSafely(range);
  }

  return { blobs, pageRanges, totalPages };
}
