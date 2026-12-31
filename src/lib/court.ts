type Setter = { id: string; createdAt: string; courtDate?: string; courtBefore?: string | null; removedAt?: string };

/**
 * The court date a case should have once this update is removed. An update posted on the
 * wrong case may have changed that case's date too. `updates` are all on the same case.
 */
export function courtDateWithout(updateId: string, updates: Setter[], current: string | null): string | null {
  const setters = updates.filter((u) => u.courtDate).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const gone = setters.find((u) => u.id === updateId);
  // A later update has already changed it, or this one never set it.
  if (!gone || gone.courtDate !== current) return current;
  const left = setters.filter((u) => u.id !== updateId && !u.removedAt);
  return left.length > 0 ? left[left.length - 1].courtDate! : setters[0].courtBefore ?? null;
}
