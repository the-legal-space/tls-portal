import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientLogOut } from "@/components/client-frame";
import { FirmBadge } from "@/components/firm-badge";
import { Bone, ClientFooter, Greeting, Loading } from "@/components/ui";
import { getClientFirms } from "@/lib/data";
import { firmTab } from "@/lib/firm-tab";

export const metadata = firmTab("Your law firms", null);

/** Only for someone who did not come from a firm. Two firms' cases never share a screen. */
export default function ClientFirmsPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 pt-6">
      <Suspense fallback={<Loading><Bone className="h-10 w-44" /><Bone className="mt-8 h-14 w-64" /><Bone className="mt-8 h-64" /></Loading>}>
        <Firms />
      </Suspense>
      <ClientFooter />
    </main>
  );
}

async function Firms() {
  const { name, firms } = await getClientFirms();
  if (firms.length === 1) redirect(`/f/${firms[0].slug}/cases`);
  return (
    <>
      <div className="flex justify-end"><ClientLogOut firm={null} /></div>
      <div className="my-8"><Greeting name={name}>Which law firm do you want to see?</Greeting></div>
      <ul className="grid gap-6 md:grid-cols-2">
        {firms.map((f) => (
          <li key={f.id} className="min-w-0">
            <Link href={`/f/${f.slug}/cases`} className="flex items-center justify-between gap-4 rounded-card border border-line bg-white p-6 hover:bg-head">
              <FirmBadge firm={f} />
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
