export const MAX_FILES = 5;
export const MAX_TOTAL_BYTES = 4 * 1024 * 1024;

const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export const ACCEPT = Object.keys(TYPES).map((t) => `.${t}`).join(",");

/** The type comes from this list, never from what the browser claims. */
export function fileType(name: string): string | null {
  return TYPES[name.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}

export function checkFiles(files: { name: string; size: number }[]): string | null {
  if (files.length > MAX_FILES) return `You can add up to ${MAX_FILES} files.`;
  if (files.some((f) => !fileType(f.name))) return "Use PDF, Word, JPG or PNG files.";
  if (files.some((f) => f.name.length > 200)) return "One file name is too long. Rename it and try again.";
  if (files.some((f) => f.size === 0)) return "One of the files is empty.";
  if (files.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_BYTES) return "These files are too big. Keep them under 4 MB in total.";
  return null;
}
