/**
 * Records the hero demo: a real preview run of the sample line sheet.
 *
 *   npm run build && npm run start   (needs GOOGLE_GENERATIVE_AI_API_KEY)
 *   node scripts/record-demo.mjs [http://localhost:3000]
 *
 * Writes public/demo/sample-run.webm and public/demo/sample-run.jpg.
 * Frames come from Chrome's screencast of a 1920x1200 window with the page
 * zoomed 1.5x (a 1280x800 layout, drawn sharp), and are encoded
 * to VP9 with the ffmpeg build that Playwright installs (set FFMPEG to use
 * another). The only edit is time: the wait while the model reads the PDF is
 * shortened to LOADING_SECONDS. Everything on screen is the real page.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const BASE_URL = process.argv[2] ?? "http://localhost:3000";
const OUT_DIR = join(process.cwd(), "public", "demo");
const VIEWPORT = { width: 1920, height: 1200 };
const ZOOM = 1.5;
const FPS = 30;
const LOADING_SECONDS = 2.4;
// The screencast delivers ~6-10 large frames a second. Acting SLOW times
// slower than the video plays and speeding it back up keeps motion smooth.
const SLOW = 3;

function findFfmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    join(homedir(), "AppData", "Local", "ms-playwright"),
    join(homedir(), ".cache", "ms-playwright"),
    join(homedir(), "Library", "Caches", "ms-playwright"),
  ].filter(Boolean);
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const dir of readdirSync(root).filter((d) => d.startsWith("ffmpeg"))) {
      for (const bin of ["ffmpeg-win64.exe", "ffmpeg-linux", "ffmpeg-mac"]) {
        const path = join(root, dir, bin);
        if (existsSync(path)) return path;
      }
    }
  }
  throw new Error("ffmpeg not found; run `npx playwright-core install ffmpeg` or set FFMPEG");
}

// Page-side helpers: a visible cursor and an eased scroll.
const PAGE_SETUP = (ZOOM_VALUE) => {
  const style = document.createElement("style");
  style.textContent = `
    body { zoom: ${ZOOM_VALUE}; }
    /* Frame the converter: hide the headline block, the demo slot itself,
       and the page sections below it */
    #convert > div:first-child, #convert > div.mt-14 { display: none !important; }
    main > section, main > div ~ *, footer { display: none !important; }
    /* The hero's browser frame already shows the address; drop the site header */
    body > div > header { display: none !important; }
    main > div:first-child { padding-top: 56px !important; }
    main { padding-bottom: 900px !important; }
    /* Local runs have no payment provider; hide the developer-only toggle */
    label[for="mvp-bypass-toggle"] { display: none !important; }
    html { scroll-behavior: auto !important; }
    #demo-cursor { position: fixed; z-index: 99999; pointer-events: none;
      width: 32px; height: 32px; transform: translate(-3px, -2px); transition: transform .12s; }
    #demo-cursor.down { transform: translate(-3px, -2px) scale(.86); }
  `;
  document.head.appendChild(style);
  const cursor = document.createElement("div");
  cursor.id = "demo-cursor";
  cursor.innerHTML = `<svg viewBox="0 0 24 24" width="32" height="32"><path d="M4 2.5v16.2l4.3-4.1 2.7 6.4 2.6-1.1-2.7-6.3h6z" fill="#16181A" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
  cursor.style.left = "1350px";
  cursor.style.top = "930px";
  // Outside <body>, so the cursor is not zoomed and tracks clientX/Y directly.
  document.documentElement.appendChild(cursor);
  addEventListener("mousemove", (e) => {
    cursor.style.left = `${e.clientX}px`;
    cursor.style.top = `${e.clientY}px`;
  });
  addEventListener("mousedown", () => cursor.classList.add("down"));
  addEventListener("mouseup", () => cursor.classList.remove("down"));
  // Scroll offset that brings `el` to `fraction` of the window height.
  window.__targetFor = (el, fraction) => {
    const y0 = scrollY;
    el.scrollIntoView({ block: "start" });
    const target = Math.max(0, scrollY - innerHeight * fraction);
    scrollTo(0, y0);
    return target;
  };
  window.__easeScroll = (to, ms) =>
    new Promise((resolve) => {
      const from = scrollY;
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / ms);
        const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        scrollTo(0, from + (to - from) * k);
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
};

const browser = await chromium.launch();
// Reduced motion switches off the page's entrance animations while recording.
const context = await browser.newContext({ viewport: VIEWPORT, reducedMotion: "reduce" });
const page = await context.newPage();
await page.goto(BASE_URL, { waitUntil: "networkidle" });
await page.evaluate(PAGE_SETUP, ZOOM);
await page.mouse.move(1350, 930);
await page.waitForTimeout(400);

// Screencast frames with their capture time.
const frames = [];
const cdp = await context.newCDPSession(page);
cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
  frames.push({ t: metadata.timestamp, jpeg: Buffer.from(data, "base64") });
  await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", {
  format: "jpeg",
  quality: 92,
  maxWidth: VIEWPORT.width,
  maxHeight: VIEWPORT.height,
});
const now = () => Date.now() / 1000;
// The screencast only emits frames when the page changes; still stretches
// reuse the last frame when the video is assembled below.

const wait = (ms) => page.waitForTimeout(ms * SLOW);
let cursor = { x: 1350, y: 930 };
// Eased cursor move over `ms` of video time.
async function glide(x, y, ms) {
  const steps = Math.round((ms / 1000) * FPS);
  const from = { ...cursor };
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    await page.mouse.move(from.x + (x - from.x) * k, from.y + (y - from.y) * k);
    await page.waitForTimeout((ms * SLOW) / steps);
  }
  cursor = { x, y };
}

const marks = { start: now() };
await wait(800);

const sample = page.getByRole("button", { name: "Try a sample line sheet" });
const box = await sample.boundingBox();
await glide(box.x + box.width / 2, box.y + box.height / 2, 1100);
await wait(250);
await sample.click();

await page.getByText("Reading your catalog").waitFor({ timeout: 15000 });
marks.loadingStart = now();
await glide(1770, 1050, 600);
await page.getByText(/Free preview:/).waitFor({ timeout: 90000 });
marks.loadingEnd = now() - 0.2;

await wait(1000);
const tableTop = await page
  .getByText(/Free preview:/)
  .evaluate((el) => window.__targetFor(el, 0.08));
await page.evaluate(([y, ms]) => window.__easeScroll(y, ms), [tableTop, 1200 * SLOW]);
await wait(1500);
const lockTop = await page
  .getByText(/more products locked/)
  .evaluate((el) => window.__targetFor(el, 0.62));
await page.evaluate(([y, ms]) => window.__easeScroll(y, ms), [lockTop, 3600 * SLOW]);
await wait(2200);
marks.end = now();

await cdp.send("Page.stopScreencast");
await browser.close();

// Map output time to capture time: everything plays SLOW times faster than
// it was acted, except the model's wait, which is squeezed to LOADING_SECONDS.
const pre = (marks.loadingStart - marks.start) / SLOW;
const post = (marks.end - marks.loadingEnd) / SLOW;
const total = pre + LOADING_SECONDS + post;
const toCapture = (t) =>
  t < pre
    ? marks.start + t * SLOW
    : t < pre + LOADING_SECONDS
      ? marks.loadingStart + ((t - pre) / LOADING_SECONDS) * (marks.loadingEnd - marks.loadingStart)
      : marks.loadingEnd + (t - pre - LOADING_SECONDS) * SLOW;

frames.sort((a, b) => a.t - b.t);
const pick = (t) => {
  let best = frames[0];
  for (const f of frames) {
    if (f.t <= t) best = f;
    else break;
  }
  return best;
};

mkdirSync(OUT_DIR, { recursive: true });
const ffmpeg = spawn(findFfmpeg(), [
  "-hide_banner", "-loglevel", "error",
  "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "pipe:0",
  "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2",
  "-an", "-f", "webm", "-y", join(OUT_DIR, "sample-run.webm"),
]);
ffmpeg.stderr.pipe(process.stderr);
const count = Math.round(total * FPS);
for (let i = 0; i < count; i++) {
  const frame = pick(toCapture(i / FPS));
  if (!ffmpeg.stdin.write(frame.jpeg)) await new Promise((r) => ffmpeg.stdin.once("drain", r));
}
ffmpeg.stdin.end();
await new Promise((resolve, reject) =>
  ffmpeg.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`)))),
);

// Poster: the results table, so a paused or blocked video still shows output.
writeFileSync(join(OUT_DIR, "sample-run.jpg"), pick(marks.loadingEnd + 0.8 * SLOW).jpeg);
console.log(
  `frames captured: ${frames.length}, video: ${total.toFixed(1)}s ` +
    `(loading ${(marks.loadingEnd - marks.loadingStart).toFixed(1)}s shown as ${LOADING_SECONDS}s)`,
);
