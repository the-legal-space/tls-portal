export const field =
  "w-full rounded-2xl border border-line bg-canvas px-5 text-base outline-none focus:border-ink focus:bg-white";
export const label = "mb-2.5 block text-sm font-semibold";

/** Says that something was saved. */
export function FormDone({ children }: { children?: string }) {
  if (!children) return null;
  return <p role="status" className="rounded-2xl bg-mint px-5 py-4 text-sm leading-relaxed font-medium [overflow-wrap:anywhere]">{children}</p>;
}

export function FormError({ children }: { children?: string }) {
  if (!children) return null;
  return <p role="alert" className="rounded-2xl bg-rose px-5 py-4 text-sm leading-relaxed font-medium [overflow-wrap:anywhere]">{children}</p>;
}
