import { connection } from "next/server";
import { store } from "@/lib/sample-store";

/** A firm's logo is public. A new logo gets a new ID, so phones can keep the old one. */
export async function GET(_: Request, { params }: RouteContext<"/logo/[id]">) {
  await connection();
  const { id } = await params;
  const logo = store.firms.find((f) => f.logo?.id === id)?.logo;
  if (!logo) return new Response("Not found", { status: 404 });
  return new Response(logo.bytes, {
    headers: { "Content-Type": logo.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
