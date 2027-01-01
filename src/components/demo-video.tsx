"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * The silent demo film. It loads and plays only while it is on the screen, to save people's data.
 * For someone who turned motion off or is saving data, it waits for a tap.
 */
export function DemoVideo({ label }: { label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const film = video.current!;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    stopped.current = Boolean(saving) || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const watch = new IntersectionObserver(([seen]) => {
      if (!seen.isIntersecting) film.pause();
      // A browser may refuse to start by itself. The button still works.
      else if (!stopped.current) film.play().catch(() => {});
    }, { threshold: 0.35 });
    watch.observe(film);
    return () => watch.disconnect();
  }, []);

  function toggle() {
    const film = video.current!;
    stopped.current = !film.paused;
    if (film.paused) film.play().catch(() => {});
    else film.pause();
  }

  return (
    <div className="relative aspect-[4/5] sm:aspect-video">
      <picture>
        <source media="(width >= 40rem)" srcSet="/demo-wide.webp" />
        <img src="/demo-tall.webp" alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      </picture>
      <video
        ref={video} muted loop playsInline preload="none" aria-label={label}
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
        className="absolute inset-0 size-full object-cover"
      >
        <source media="(width >= 40rem)" src="/demo-wide.mp4" type="video/mp4" />
        <source src="/demo-tall.mp4" type="video/mp4" />
      </video>
      <button
        type="button" onClick={toggle} aria-label={playing ? "Pause the video" : "Play the video"}
        className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-white text-ink shadow-lg sm:right-6 sm:bottom-6"
      >
        {playing ? <Pause className="size-5" aria-hidden="true" /> : <Play className="size-5" aria-hidden="true" />}
      </button>
    </div>
  );
}
