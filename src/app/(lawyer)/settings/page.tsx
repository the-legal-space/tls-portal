import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginButtonCard } from "@/components/login-button-card";
import { LookForm } from "@/components/look-form";
import { Bone, Detail, FolderCard, Loading, PageTitle } from "@/components/ui";
import { product } from "@/config/product";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageTitle first="Firm" note="How your firm looks to your clients.">settings</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-96" /><Bone className="mt-6 h-48" /></Loading>}>
        <FirmSettings />
      </Suspense>
    </>
  );
}

async function FirmSettings() {
  const { firm, kind, cacNumber, enrolmentNumber, button } = await getSettings();
  return (
    <div className="grid gap-6">
      <LookForm firm={firm} />
      <LoginButtonCard {...button} colour={firm.colour} />
      <FolderCard tone="sky" title="Firm details" side="Approved">
        <dl className="grid gap-6 @md:grid-cols-3">
          <Detail label={kind === "solo" ? "Name" : "Name of firm"}>{firm.name}</Detail>
          {cacNumber && <Detail label="CAC registration number">{cacNumber}</Detail>}
          <Detail label="Supreme Court enrolment number">{enrolmentNumber}</Detail>
        </dl>
        <p className="mt-6 border-t border-line pt-6 text-sm leading-relaxed text-muted">
          We checked these when we approved you, so they cannot be changed here. To change one, contact {product.company}.
        </p>
      </FolderCard>
    </div>
  );
}
