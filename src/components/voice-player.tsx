"use client";

import { Pause, Play } from "lucide-react";
import { useRef, useState } from "react";
import { clock } from "@/lib/voice";

/** The length comes from us, because some phones save recordings without it. */
export function VoicePlayer({ src, seconds, label = "voice note" }: { src: string; seconds: number; label?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [failed, setFailed] = useState(false);

  const toggle = () => {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) return player.pause();
    // Only one voice note plays at a time.
    document.querySelectorAll("audio").forEach((other) => other !== player && other.pause());
    setFailed(false);
    if (player.error) player.load();
    player.play().catch((e: Error) => e.name !== "AbortError" && setFailed(true));
  };

  return (
    <div>
      <div className="flex items-center gap-4 rounded-2xl bg-mint p-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={`${playing ? "Pause" : "Play"} ${label}`}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-white hover:bg-neutral-800"
        >
          {playing ? <Pause className="size-5" aria-hidden="true" /> : <Play className="ml-0.5 size-5" aria-hidden="true" />}
        </button>
        <div className="min-w-0 flex-1">
          <input
            type="range"
            min={0}
            max={seconds}
            step={1}
            value={Math.min(Math.floor(at), seconds)}
            aria-label={`Move through ${label}`}
            aria-valuetext={`${clock(at)} of ${clock(seconds)}`}
            onChange={(e) => {
              const to = Number(e.target.value);
              setAt(to);
              if (audio.current) audio.current.currentTime = to;
            }}
            className="block h-6 w-full cursor-pointer accent-ink"
          />
          <p className="mt-1 flex justify-between text-xs font-medium tabular-nums">
            <span>{clock(Math.min(at, seconds))}</span>
            <span>{clock(seconds)}</span>
          </p>
        </div>
      </div>
      {failed && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">We could not play this. Check your internet and try again.</p>
      )}
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
        onEnded={(e) => {
          setPlaying(false);
          setAt(0);
          e.currentTarget.currentTime = 0;
        }}
      />
    </div>
  );
}
