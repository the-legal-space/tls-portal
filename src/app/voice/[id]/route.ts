import { openVoice } from "@/lib/data";

/** Sends the sound in the parts a phone asks for. iPhones will not play it any other way. */
export async function GET(request: Request, { params }: RouteContext<"/voice/[id]">) {
  const { id } = await params;
  const asked = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  const voice = await openVoice(id, !asked || asked[1] === "0");
  // The same answer for a missing voice note and one that is not yours.
  if (!voice) return new Response("This voice note is not available. Log in and try again.", { status: 404 });

  const size = voice.bytes.length;
  const headers: Record<string, string> = {
    "Content-Type": voice.type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (!asked || (!asked[1] && !asked[2])) return new Response(voice.bytes, { headers });

  // "bytes=-500" means the last 500.
  const start = asked[1] ? Number(asked[1]) : Math.max(size - Number(asked[2]), 0);
  const end = asked[1] && asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(voice.bytes.slice(start, end + 1), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}` },
  });
}
