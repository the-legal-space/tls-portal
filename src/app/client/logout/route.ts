import { firmBySlug } from "@/lib/members";
import { signOutClient } from "@/lib/session";

/**
 * A full page load, not an in app move. The browser tab forgets every page and
 * redirect of this client, which matters when a family shares one phone.
 */
export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  const firm = firmBySlug(form?.get("firm"));
  await signOutClient();
  return new Response(null, { status: 303, headers: { Location: firm ? `/f/${firm.slug}` : "/client", "Cache-Control": "no-store" } });
}
