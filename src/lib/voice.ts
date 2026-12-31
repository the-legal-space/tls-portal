import { product } from "@/config/product";

export const MAX_SECONDS = product.voiceMinutes * 60;

/** Well above 5 minutes on any phone, so nobody records for 5 minutes and is then refused. */
export const MAX_VOICE_BYTES = 8 * 1024 * 1024;

/** 65 is 1:05 */
export function clock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Read from the sound itself, never from what the browser claims. Null when it is not a recording. */
export function voiceType(bytes: Uint8Array): string | null {
  const text = String.fromCharCode(...bytes.slice(0, 12));
  if (text.startsWith("\x1a\x45\xdf\xa3")) return "audio/webm";
  if (text.startsWith("OggS")) return "audio/ogg";
  if (text.slice(4, 8) === "ftyp") return "audio/mp4";
  return null;
}
