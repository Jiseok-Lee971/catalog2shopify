"use client";

import { useEffect } from "react";

/**
 * Fades in elements marked `data-reveal` as they scroll into view
 * (`data-reveal="stagger"` brings the children in one after another).
 *
 * Progressive enhancement: nothing is hidden in the server HTML. Only elements
 * still below the fold when this runs are held back, so the page stays complete
 * without JavaScript, and with reduced motion it does nothing.
 */
export default function ScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]")
    ).filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.9);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.revealState = "in";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );

    for (const el of targets) {
      el.dataset.revealState = "wait";
      observer.observe(el);
    }

    return () => {
      observer.disconnect();
      for (const el of targets) delete el.dataset.revealState;
    };
  }, []);

  return null;
}
