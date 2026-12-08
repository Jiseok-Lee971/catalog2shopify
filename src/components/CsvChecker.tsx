"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  Upload,
  Wand2,
} from "lucide-react";
import { track } from "@/lib/analytics";
import {
  checkShopifyCsv,
  decodeCsvBytes,
  type CheckIssue,
  type CheckResult,
} from "@/lib/shopifyCsvCheck";

/** A small file with the problems people hit most, for the "try it" link. */
const SAMPLE_CSV = [
  "Title,handle,Option1 name,Option1 value,SKU,Price,Compare-at price,Barcodes,Status,Published on online store,Weight value (grams),Weight unit for display",
  "Organic Tote Bag,Organic Tote Bag,Color,Black,TB-BLK,$24.99,,36000291452,Active,yes,250g,grams",
  ",Organic Tote Bag,Colour,Natural ,TB-NAT,24.99,,7.4101E+11,,,250,grams",
  ",Organic Tote Bag,,Navy,TB-NVY,24.99,,,,,250,grams",
  ",Organic Tote Bag,,Navy,TB-NVY,24.99,,,,,250,grams",
  "Kids Tee,kids-tee,Size,2-Jan,KT-23,,,,draft,false,120,g",
].join("\n");

const FORMAT_LABEL: Record<CheckResult["format"], string> = {
  current: "Current Shopify template",
  legacy: "Older Shopify template (still accepted)",
  mixed: "Mix of old and new headers",
  unknown: "Headers not recognized",
};

function formatLines(lines: number[]): string {
  if (lines.length === 0) return "";
  const shown = lines.slice(0, 12).join(", ");
  const more = lines.length - 12;
  return `${lines.length === 1 ? "Line" : "Lines"} ${shown}${more > 0 ? ` and ${more} more` : ""}`;
}

function IssueCard({ issue }: { issue: CheckIssue }) {
  const isError = issue.severity === "error";
  return (
    <li className="rounded-[12px] border border-[#E6E6E1] bg-white px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-start gap-2.5">
          {isError ? (
            <AlertCircle aria-hidden className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#B42318]" />
          ) : (
            <AlertTriangle aria-hidden className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#B54708]" />
          )}
          <h3 className="text-[15.5px] font-semibold leading-snug text-[#16181A]">
            <span className="sr-only">{isError ? "Error: " : "Warning: "}</span>
            {issue.title}
          </h3>
        </div>
        {issue.fixable && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF3EE] px-2.5 py-1 text-[12.5px] font-semibold text-[#17483A]">
            <Wand2 aria-hidden className="h-3.5 w-3.5" />
            Fixed in download
          </span>
        )}
      </div>
      <p className="mt-2 pl-[28px] text-[14.5px] leading-relaxed text-[#3D4246]">{issue.detail}</p>
      {(issue.examples.length > 0 || issue.lines.length > 0) && (
        <div className="mt-2.5 space-y-1.5 pl-[28px] text-[13.5px] text-[#5F6468]">
          {issue.examples.length > 0 && (
            <p className="flex flex-wrap gap-1.5">
              {issue.examples.map((ex) => (
                <code
                  key={ex}
                  className="max-w-full truncate rounded bg-[#F1F2EF] px-1.5 py-0.5 font-mono text-[12.5px] text-[#16181A]"
                >
                  {ex}
                </code>
              ))}
            </p>
          )}
          {issue.lines.length > 0 && <p>{formatLines(issue.lines)}</p>}
        </div>
      )}
    </li>
  );
}

export default function CsvChecker() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);

  const runCheck = useCallback(
    (name: string, text: string, byteLength: number, wasUtf8: boolean, source: string) => {
      setBusy(true);
      setReadError(null);
      setFileName(name);
      // Let the "Checking" state paint before a large file blocks the thread
      window.setTimeout(() => {
        const r = checkShopifyCsv(text, { byteLength, wasUtf8 });
        setResult(r);
        setBusy(false);
        track("csv_check_run", {
          source,
          errors: r.errorCount,
          warnings: r.warningCount,
          fixable: r.fixedCsv ? 1 : 0,
          rows: r.dataRows,
        });
      }, 30);
    },
    []
  );

  const handleFile = useCallback(
    async (file: File) => {
      if (!/\.(csv|txt|tsv)$/i.test(file.name) && file.type && !file.type.includes("csv") && !file.type.startsWith("text/")) {
        setReadError("That doesn't look like a CSV file. Choose the .csv file you plan to import.");
        return;
      }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const { text, wasUtf8 } = decodeCsvBytes(bytes);
        runCheck(file.name, text, file.size, wasUtf8, "upload");
      } catch {
        setReadError("The file couldn't be read. Try saving it again as CSV.");
      }
    },
    [runCheck]
  );

  const trySample = () => {
    runCheck("sample-with-problems.csv", SAMPLE_CSV, SAMPLE_CSV.length, true, "sample");
  };

  const reset = () => {
    setResult(null);
    setFileName(null);
    setReadError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const downloadFixed = () => {
    if (!result?.fixedCsv) return;
    const blob = new Blob([result.fixedCsv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (fileName ?? "products.csv").replace(/\.(csv|txt|tsv)$/i, "") + "-fixed.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    track("csv_check_fixed_download", {
      errors: result.errorCount,
      fixes: result.fixesApplied.length,
    });
  };

  // Problems that need the merchant come first, then the ones already fixed
  const rank = (i: CheckIssue) =>
    (i.severity === "error" ? 0 : 2) + (i.fixable ? 1 : 0);
  const ordered = [...(result?.issues ?? [])].sort((a, b) => rank(a) - rank(b));
  const remaining = ordered.filter((i) => !i.fixable);
  const remainingErrors = remaining.filter((i) => i.severity === "error").length;

  return (
    <div className="rounded-[18px] border border-[#E6E6E1] bg-white p-5 shadow-[0_1px_2px_rgba(22,24,26,0.04)] sm:p-7">
      {!result && (
        <>
          <div
            role="button"
            tabIndex={0}
            aria-label="Choose a Shopify product CSV to check"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-dashed px-6 py-12 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17483A] ${
              dragging ? "border-[#17483A] bg-[#F1F6F3]" : "border-[#D9D9D3] bg-[#FCFBF8] hover:border-[#9DB8AB]"
            }`}
          >
            {busy ? (
              <Loader2 aria-hidden className="h-8 w-8 animate-spin text-[#17483A]" />
            ) : (
              <Upload aria-hidden className="h-8 w-8 text-[#17483A]" />
            )}
            <p className="mt-3 text-[17px] font-semibold text-[#16181A]">
              {busy ? "Checking…" : "Drop your product CSV here"}
            </p>
            <p className="mt-1 text-[14.5px] text-[#5F6468]">
              or click to choose a file. It never leaves your browser.
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.txt,.tsv,text/csv"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
          </div>
          {readError && (
            <p role="alert" className="mt-3 text-[14px] text-[#B42318]">
              {readError}
            </p>
          )}
          <p className="mt-4 text-center text-[14px] text-[#5F6468]">
            No file handy?{" "}
            <button
              type="button"
              onClick={trySample}
              className="font-medium text-[#17483A] underline decoration-[#17483A]/35 underline-offset-[3px] hover:decoration-[#17483A]"
            >
              Try a sample file with common mistakes
            </button>
          </p>
        </>
      )}

      {result && (
        <div aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-[14.5px] text-[#3D4246]">
              <FileText aria-hidden className="h-4 w-4 shrink-0 text-[#5F6468]" />
              <span className="truncate font-medium text-[#16181A]">{fileName}</span>
            </div>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#3D4246] transition hover:text-[#16181A]"
            >
              <RotateCcw aria-hidden className="h-4 w-4" />
              Check another file
            </button>
          </div>

          {/* Summary */}
          <div
            className={`mt-4 rounded-[14px] px-5 py-4 ${
              result.errorCount > 0
                ? "bg-[#FEF3F2]"
                : result.warningCount > 0
                  ? "bg-[#FFFAEB]"
                  : "bg-[#EAF3EE]"
            }`}
          >
            <p className="flex items-center gap-2 text-[17px] font-semibold text-[#16181A]">
              {result.errorCount === 0 && result.warningCount === 0 ? (
                <>
                  <CheckCircle2 aria-hidden className="h-5 w-5 text-[#17483A]" />
                  No problems found. This file looks ready to import.
                </>
              ) : (
                <>
                  {result.errorCount > 0
                    ? `${result.errorCount} ${result.errorCount === 1 ? "error" : "errors"}`
                    : "No errors"}
                  {result.warningCount > 0 &&
                    ` · ${result.warningCount} ${result.warningCount === 1 ? "warning" : "warnings"}`}
                </>
              )}
            </p>
            <p className="mt-1 text-[14px] text-[#5F6468]">
              {result.products} {result.products === 1 ? "product" : "products"},{" "}
              {result.variants} {result.variants === 1 ? "variant" : "variants"},{" "}
              {result.dataRows} {result.dataRows === 1 ? "row" : "rows"} · {FORMAT_LABEL[result.format]}
            </p>
          </div>

          {/* Fixed download */}
          {result.fixedCsv && (
            <div className="mt-4 rounded-[14px] border border-[#D5E3DB] bg-[#F7FAF8] px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[15.5px] font-semibold text-[#16181A]">
                    We fixed what has one right answer
                  </p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[14px] text-[#3D4246]">
                    {result.fixesApplied.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={downloadFixed}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#17483A] px-5 text-[15px] font-semibold text-white transition hover:bg-[#113A2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17483A]"
                >
                  <Download aria-hidden className="h-4 w-4" />
                  Download fixed CSV
                </button>
              </div>
              {remaining.length > 0 && (
                <p className="mt-3 text-[13.5px] text-[#5F6468]">
                  {remaining.length} {remaining.length === 1 ? "problem needs" : "problems need"} you
                  {remainingErrors > 0 ? `, including ${remainingErrors} ${remainingErrors === 1 ? "error" : "errors"}` : ""}.
                  Fix {remaining.length === 1 ? "it" : "them"} in the downloaded file before importing.
                </p>
              )}
            </div>
          )}

          {result.issues.length > 0 && (
            <ul className="mt-5 space-y-3">
              {ordered.map((issue) => (
                <IssueCard key={issue.rule} issue={issue} />
              ))}
            </ul>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECECE7] pt-5 text-[14.5px] text-[#3D4246]">
            <p>Starting from a supplier PDF instead of a spreadsheet?</p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-semibold text-[#17483A] hover:underline"
            >
              Turn the PDF into a Shopify CSV
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
