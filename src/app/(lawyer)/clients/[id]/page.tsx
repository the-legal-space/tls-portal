import { ArrowLeft, FolderPlus, Pencil, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CaseCard } from "@/components/case-list";
import { Bone, darkPill, Detail, FolderCard, lightPill, Loading, Notice } from "@/components/ui";
import { getClientPage } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { showPhone } from "@/lib/phone";

// The client's name stays out of the browser tab and history.
export const metadata: Metadata = { title: "Client" };

export default function ClientPage({ params }: PageProps<"/clients/[id]">) {
  return (
    <>
      <Link href="/clients" className="-mt-2 mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> All clients
      </Link>
      <Suspense fallback={<Loading><Bone className="h-14 w-64" /><Bone className="mt-8 h-52" /><Bone className="mt-6 h-72" /></Loading>}>
        <ClientView params={params} />
      </Suspense>
    </>
  );
}

async function ClientView({ params }: Pick<PageProps<"/clients/[id]">, "params">) {
  const client = await getClientPage((await params).id);
  if (!client) notFound();
  const newCase = `/cases/new?client=${client.id}`;

  return (
    <>
      <header className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight break-words">{client.name}</h1>
          <p className="mt-2 text-sm text-muted">{showPhone(client.phone)}</p>
        </div>
        <Link href={newCase} className={`${darkPill} shrink-0`}>
          New case <FolderPlus className="size-4" aria-hidden="true" />
        </Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <section className="min-w-0">
          <h2 className="mb-6 text-lg font-semibold">{client.cases.length === 1 ? "1 case" : `${client.cases.length} cases`}</h2>
          {client.cases.length === 0 ? (
            <Notice title="No case yet" action={<Link href={newCase} className={darkPill}>Add a case</Link>}>
              Add a case, then you can post updates to this client.
            </Notice>
          ) : (
            <ul className="grid gap-6 md:max-lg:grid-cols-2 2xl:grid-cols-2">
              {client.cases.map((c) => <li key={c.id} className="min-w-0"><CaseCard row={c} /></li>)}
            </ul>
          )}
        </section>

        <div className="min-w-0">
          <FolderCard tone="rose" title="Client details">
            <dl className="grid gap-6">
              <Detail label="Agreed to messages">{formatDate(client.consentedAt)}</Detail>
            </dl>
            <div className="mt-6 grid gap-3">
              <a href={`tel:${client.phone}`} className={`${lightPill} w-full`}>
                Call client <Phone className="size-4" aria-hidden="true" />
              </a>
              <Link href={`/clients/${client.id}/edit`} className={`${lightPill} w-full`}>
                Edit client <Pencil className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </FolderCard>
        </div>
      </div>
    </>
  );
}
