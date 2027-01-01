import { timingSafeEqual } from "node:crypto";
import { renewDuePlans } from "@/lib/payments";

// Charges the firms whose plan ended today and have auto renew on. Call it once a day, for example
// with Vercel Cron, which sends CRON_SECRET by itself. Without that secret it is closed.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const sent = Buffer.from(request.headers.get("authorization") ?? "");
  const right = Buffer.from(`Bearer ${secret}`);
  if (!secret || sent.length !== right.length || !timingSafeEqual(sent, right)) return new Response(null, { status: 404 });
  return Response.json(await renewDuePlans());
}
