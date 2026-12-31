import { unstable_rethrow } from "next/navigation";

export const OFFLINE = "We could not reach the portal. Check your internet and try again.";

/** Turns lost internet into a message on the form, so nothing typed is lost. Moving to another page still works. */
export async function safely<T>(work: Promise<T>): Promise<T | { error: string }> {
  try {
    return await work;
  } catch (e) {
    unstable_rethrow(e);
    return { error: OFFLINE };
  }
}
