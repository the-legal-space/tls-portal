"use client";

import { useEffect } from "react";

/**
 * Plays each `.reveal` once, when it is well inside the screen. Only things still below the screen are hidden first,
 * so without JavaScript, or with motion turned off, everything simply shows.
 */
export function ScrollMotion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const line = () => innerHeight * 0.86;
    const waiting = [...document.querySelectorAll<HTMLElement>(".reveal")].filter((e) => e.getBoundingClientRect().top > line());
    const watch = new IntersectionObserver((seen) => {
      for (const { target, isIntersecting } of seen) {
        if (!isIntersecting) continue;
        (target as HTMLElement).dataset.motion = "play";
        watch.unobserve(target);
      }
      // The tall top margin also counts what someone jumped past, so nothing stays hidden above them.
    }, { rootMargin: "100000px 0px -14% 0px" });
    for (const e of waiting) {
      e.dataset.motion = "wait";
      watch.observe(e);
    }
    return () => {
      watch.disconnect();
      for (const e of waiting) delete e.dataset.motion;
    };
  }, []);
  return null;
}
