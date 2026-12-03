"use client";

import type { ReactNode } from "react";

// Buttons outside <CatalogConverter> (header, pricing card, closing banner)
// talk to it through these window events, so every "Choose a PDF" on the page
// opens the same file picker. The event is dispatched inside the click
// handler, which keeps the user gesture the browser needs to open a picker.
export const OPEN_PICKER_EVENT = "c2c:open-picker";
export const TRY_SAMPLE_EVENT = "c2c:try-sample";

export function OpenPickerButton({
  className,
  children = "Choose a PDF",
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(OPEN_PICKER_EVENT))}
    >
      {children}
    </button>
  );
}

export function TrySampleButton({
  className,
  children = "Try the sample line sheet",
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(TRY_SAMPLE_EVENT))}
    >
      {children}
    </button>
  );
}
