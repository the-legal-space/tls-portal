import { Eye, FileText, Paperclip } from "lucide-react";
import { formatDate } from "@/lib/dates";
import type { CaseDocument } from "@/lib/types";

export function DocumentList({ documents }: { documents: CaseDocument[] }) {
  if (documents.length === 0) return <p className="text-sm text-muted">No documents yet.</p>;
  return (
    <ul className="-my-5 divide-y divide-line">
      {documents.map((d) => (
        <li key={d.id}>
          <a href={`/files/${d.id}`} target="_blank" rel="noreferrer" className="group flex items-center gap-4 py-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lilac">
              <FileText className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold group-hover:underline [overflow-wrap:anywhere]">{d.name}</span>
              <span className="mt-1 block text-xs text-muted">{formatDate(d.createdAt)}</span>
            </span>
            <Eye className="size-5 shrink-0" aria-hidden="true" />
            <span className="sr-only">View</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Small links under an update, for the files sent with it. */
export function UpdateFiles({ files }: { files: CaseDocument[] }) {
  if (files.length === 0) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-3">
      {files.map((f) => (
        <li key={f.id} className="min-w-0">
          <a
            href={`/files/${f.id}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-lilac px-4 text-xs font-medium hover:brightness-95"
          >
            <Paperclip className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{f.name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
