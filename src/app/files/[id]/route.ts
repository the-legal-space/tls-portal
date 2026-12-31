import { openDocument } from "@/lib/data";
import { fileType } from "@/lib/files";

/** Files open in their own tab, so this must look right without the app around it. */
const missing = () =>
  new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>File not available</title>
<body style="margin:0;padding:24px;background:#f8f8f8;color:#080808;font:16px/1.6 system-ui,sans-serif">
<div style="max-width:400px;margin:0 auto;padding:24px;border-radius:24px;background:#fff">
<h1 style="margin:0 0 8px;font-size:20px">This file is not available</h1>
<p style="margin:0;color:#5f5f5f">Log in and try again. If it still does not open, it may have been removed.</p></div></body></html>`,
    { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" } },
  );

export async function GET(_: Request, { params }: RouteContext<"/files/[id]">) {
  const file = await openDocument((await params).id);
  // The same answer for a missing file and a file that is not yours.
  if (!file) return missing();

  const type = fileType(file.name) ?? "application/octet-stream";
  const show = type === "application/pdf" || type.startsWith("image/");
  return new Response(file.bytes, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `${show ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name).replace(/['()*]/g, "_")}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
