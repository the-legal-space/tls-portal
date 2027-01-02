import { recordReport } from "@/lib/sms";
import { readReport, signatureMatches } from "@/lib/termii-report";

// Termii calls this when a message is delivered or fails. Put its address in the Termii dashboard.
// Without TERMII_SECRET_KEY it is closed.
export async function POST(request: Request) {
  const secret = process.env.TERMII_SECRET_KEY;
  if (!secret) return new Response(null, { status: 404 });
  const body = await request.text();
  if (!signatureMatches(body, request.headers.get("x-termii-signature"), secret)) return new Response(null, { status: 401 });
  const report = readReport(body);
  if (report) recordReport(report.providerId, report.status);
  return new Response(null, { status: 200 });
}
