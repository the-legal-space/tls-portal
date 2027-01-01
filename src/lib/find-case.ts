/** Finds a case by any words in its name or its client's name, in any order. */
export function matchesCase(c: { title: string; clientName: string }, search: string) {
  const words = `${c.title} ${c.clientName}`.toLowerCase();
  return search.toLowerCase().split(/\s+/).every((part) => words.includes(part));
}
