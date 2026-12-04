// Monthly health check for the live site, run by
// .github/workflows/monthly-health-check.yml (and by hand when needed).
// It loads the home page and sitemap, then runs one free preview of the
// sample line sheet through /api/parse-pdf, the same path a visitor uses.
// A failure here usually means the Gemini model was retired or the API key
// stopped working: change GEMINI_MODEL / GOOGLE_GENERATIVE_AI_API_KEY in
// Vercel. Costs one Gemini Flash-Lite call (a fraction of a cent).
// Run: node scripts/health-check.mjs [base-url]
import { readFile } from "node:fs/promises";

const BASE_URL = (
  process.argv[2] ||
  process.env.HEALTH_CHECK_URL ||
  "https://www.catalogtocsv.com"
).replace(/\/$/, "");
const SAMPLE_PDF = new URL("../public/sample-wholesale-line-sheet.pdf", import.meta.url);
// A healthy run detected 13 products (2026-12-04); allow for model variance
// but catch a model that silently returns little or nothing.
const MIN_DETECTED = 6;

const failures = [];

function fail(step, message) {
  failures.push(`${step}: ${message}`);
  console.error(`FAIL  ${step}: ${message}`);
}

async function checkPage(path) {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return fail(`GET ${path}`, `HTTP ${res.status}`);
    console.log(`ok    GET ${path}`);
  } catch (error) {
    fail(`GET ${path}`, error.message);
  }
}

async function checkPreview() {
  const step = "preview of sample PDF";
  try {
    const bytes = await readFile(SAMPLE_PDF);
    const form = new FormData();
    form.append(
      "file",
      new Blob([bytes], { type: "application/pdf" }),
      "sample-wholesale-line-sheet.pdf"
    );
    form.append("mode", "preview");
    form.append("markupMultiplier", "2");

    const started = Date.now();
    const res = await fetch(`${BASE_URL}/api/parse-pdf`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(180_000),
    });
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    const body = await res.json().catch(() => null);

    if (!res.ok) {
      return fail(step, `HTTP ${res.status} ${body?.error ?? ""}`.trim());
    }
    const detected = body?.stats?.totalDetected ?? 0;
    const first = body?.products?.[0];
    if (detected < MIN_DETECTED) {
      return fail(step, `only ${detected} products detected (expected ${MIN_DETECTED}+)`);
    }
    if (!first?.title || !first?.variants?.length) {
      return fail(step, "first product has no title or variants");
    }
    console.log(
      `ok    ${step}: ${detected} products detected in ${seconds}s (first: "${first.title}")`
    );
  } catch (error) {
    fail(step, error.message);
  }
}

console.log(`Health check for ${BASE_URL}`);
await checkPage("/");
await checkPage("/sitemap.xml");
await checkPreview();

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll checks passed.");
