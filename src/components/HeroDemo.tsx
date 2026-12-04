"use client";

import { useEffect, useState } from "react";
import SampleRunDemo from "@/components/SampleRunDemo";

/**
 * Screen recording of a real preview run on the sample line sheet
 * (scripts/record-demo.mjs). Shown in a browser frame from the sm breakpoint
 * up; on phones a desktop recording is too small to read, so the static
 * PDF-to-CSV excerpt is shown instead.
 */
const VIDEO_SRC = "/demo/sample-run.webm";
const POSTER_SRC = "/demo/sample-run.jpg";

export default function HeroDemo() {
  // null until mounted, so the server render never ships a video to phones.
  const [wide, setWide] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 640px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  if (wide === false || failed) {
    return (
      <div className="mx-auto max-w-[620px]">
        <SampleRunDemo />
      </div>
    );
  }

  return (
    <figure className="mx-auto max-w-[1080px]">
      <div className="overflow-hidden rounded-[18px] border border-[#DCDCD5] bg-white shadow-[0_2px_4px_rgba(16,24,20,0.04),0_40px_80px_-40px_rgba(16,24,20,0.35)]">
        {/* Window bar */}
        <div className="flex h-10 items-center gap-2 border-b border-[#EAEAE4] bg-[#F6F5F1] px-4">
          <span className="h-2.5 w-2.5 rounded-full bg-[#E2E1DA]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#E2E1DA]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#E2E1DA]" />
          <span className="mx-auto rounded-md bg-white px-3 py-1 font-mono text-[11.5px] text-[#6B7075]">
            catalogtocsv.com
          </span>
          <span className="w-[42px]" aria-hidden="true" />
        </div>
        <div className="aspect-[16/10] bg-[#FBFAF7]">
          {wide && (
            <video
              src={VIDEO_SRC}
              poster={POSTER_SRC}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              onError={() => setFailed(true)}
              aria-label="Recording of CatalogToCSV previewing products from the sample line sheet"
              className="h-full w-full object-cover object-top"
            />
          )}
        </div>
      </div>
      <figcaption className="mt-4 text-center text-[13.5px] text-[#6B7075]">
        A real preview run on our 3-page sample line sheet. The wait while it
        reads the PDF, about 8 seconds, is shortened.
      </figcaption>
    </figure>
  );
}
