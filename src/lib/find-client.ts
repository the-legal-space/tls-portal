/** Finds a client by name, by the name of a case, or by a phone number typed in any way. */
export function matchesClient(c: { name: string; phone: string; caseTitles: string[] }, search: string) {
  const term = search.trim().toLowerCase();
  if (!term) return true;
  if ([c.name, ...c.caseTitles].some((words) => words.toLowerCase().includes(term))) return true;
  // 0803, 234803 and +234 803 all mean the same number.
  if (!/^[\d\s().+-]*\d[\d\s().+-]*$/.test(term)) return false;
  const digits = term.replace(/\D/g, "").replace(/^(234|0)/, "");
  // Only the first 0 so far, so everyone still matches.
  return c.phone.slice(4).includes(digits);
}
