export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The firm's name for its web address: "Ọlá & Sons" becomes "ola-sons". Two firms never share one. */
export function slugFor(name: string, taken: (slug: string) => boolean) {
  const base = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 50).replace(/^-+|-+$/g, "") || "firm";
  let slug = base;
  for (let n = 2; taken(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/** The case page. It names the firm, so a client who must log in again still sees their own firm. */
export const clientCasePath = (caseId: string, slug: string) => `/c/${caseId}?firm=${slug}`;
