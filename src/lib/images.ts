export const MAX_LOGO_BYTES = 1024 * 1024;
export const LOGO_ACCEPT = "image/png,image/jpeg,image/webp";

/** Read from the picture itself. No SVG, because an SVG can carry code. */
export function imageType(bytes: Uint8Array): string | null {
  const text = String.fromCharCode(...bytes.slice(0, 12));
  if (text.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (text.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (text.startsWith("RIFF") && text.slice(8) === "WEBP") return "image/webp";
  return null;
}
