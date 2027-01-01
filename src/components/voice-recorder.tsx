"use client";

import { Mic, RotateCcw, Square, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { VOICE_UPDATE_CREDITS } from "@/config/plans";
import { product } from "@/config/product";
import { clock, MAX_SECONDS } from "@/lib/voice";
import { darkPill, lightPill } from "./ui";
import { VoicePlayer } from "./voice-player";

export type Recording = { blob: Blob; url: string; seconds: number };

// The first one plays on both Android and iPhone, so use it when the phone can.
const FORMATS = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/mp4"];

const problem = (e: unknown) =>
  e instanceof DOMException && e.name === "NotAllowedError"
    ? "We cannot use your microphone. Allow it in your browser settings and try again."
    : e instanceof DOMException && e.name === "NotFoundError"
      ? "We could not find a microphone on this device."
      : "We could not start recording. Try again.";

export function VoiceRecorder({ value, onChange, onBusy }: {
  value: Recording | null;
  onChange: (recording: Recording | null) => void;
  /** True while recording, so the form cannot be sent half way. */
  onBusy: (busy: boolean) => void;
}) {
  const recorder = useRef<MediaRecorder | null>(null);
  const gone = useRef(false);
  const [state, setState] = useState<"idle" | "asking" | "recording">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");

  // Turn the microphone off if the lawyer leaves the page.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
    };
  }, []);

  const remove = () => {
    if (value) URL.revokeObjectURL(value.url);
    onChange(null);
  };

  const start = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser cannot record. Open the portal in Chrome or Safari.");
      return;
    }
    setState("asking");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      const mic = stream;
      if (gone.current) return mic.getTracks().forEach((t) => t.stop());
      const mimeType = FORMATS.find((f) => MediaRecorder.isTypeSupported(f));
      // Clear for speech, and small. Some phones use more: 5 minutes can reach 3 to 5 MB.
      const active = new MediaRecorder(mic, { mimeType, audioBitsPerSecond: 32_000 });
      const parts: Blob[] = [];
      const began = Date.now();
      const length = () => Math.min((Date.now() - began) / 1000, MAX_SECONDS);
      const timer = setInterval(() => {
        setElapsed(length());
        if (length() >= MAX_SECONDS && active.state === "recording") active.stop();
      }, 250);
      active.ondataavailable = (e) => e.data.size > 0 && parts.push(e.data);
      // Also runs when a phone call takes the microphone, so nothing said is lost.
      active.onstop = () => {
        clearInterval(timer);
        mic.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        if (gone.current) return;
        const seconds = Math.round(length());
        const blob = new Blob(parts, { type: active.mimeType });
        setState("idle");
        onBusy(false);
        if (seconds < 1 || blob.size === 0) return setError("That was too short. Try again.");
        onChange({ blob, url: URL.createObjectURL(blob), seconds });
      };
      active.start();
      recorder.current = active;
      remove();
      setElapsed(0);
      setState("recording");
      onBusy(true);
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      setState("idle");
      setError(problem(e));
    }
  };

  if (state === "recording") {
    return (
      <div>
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-rose p-5">
          <span className="flex items-center gap-3 text-sm font-semibold" role="status">
            <span className="size-3 animate-pulse rounded-full bg-danger" aria-hidden="true" /> Recording
          </span>
          <span className="text-sm font-semibold tabular-nums">{clock(elapsed)} / {clock(MAX_SECONDS)}</span>
        </div>
        <button type="button" onClick={() => recorder.current?.stop()} className={`${darkPill} mt-4 min-h-13 w-full`}>
          Stop <Square className="size-4 fill-current" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div>
      {value ? (
        <>
          <VoicePlayer key={value.url} src={value.url} seconds={value.seconds} label="your voice note" />
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" onClick={start} disabled={state === "asking"} className={`${lightPill} px-3`}>
              Redo <RotateCcw className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={remove} className={`${lightPill} px-3`}>
              Delete <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={start}
            disabled={state === "asking"}
            className={`${lightPill} w-full border-dashed border-neutral-400`}
          >
            <Mic className="size-4" aria-hidden="true" /> {state === "asking" ? "Allow the microphone" : "Record a voice note"}
          </button>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Up to {product.voiceMinutes} minutes. An update with a voice note uses {VOICE_UPDATE_CREDITS} credits.
          </p>
        </>
      )}
      {error && <p role="alert" className="mt-4 text-sm leading-relaxed font-medium text-danger">{error}</p>}
    </div>
  );
}
