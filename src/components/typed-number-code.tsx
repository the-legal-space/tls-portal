import { showPhone } from "@/lib/phone";
import { SAMPLE_CODE } from "@/lib/sample-store";
import type { Firm } from "@/lib/types";
import { CodeForm } from "./code-form";

/** The code form for someone who typed their number, not for a link in a message. */
export function TypedNumberCode({ phone, firm }: { phone: string; firm: Firm | null }) {
  return (
    <>
      <p className="mb-6 text-sm leading-relaxed text-muted">
        If <strong className="font-semibold whitespace-nowrap text-ink">{showPhone(phone)}</strong> is with {firm?.name ?? "a law firm"}, we sent it a code. No code? Check with your law firm.
      </p>
      <CodeForm sample={SAMPLE_CODE} linkId={null} changeAt={firm ? `/f/${firm.slug}` : "/client"} />
    </>
  );
}
