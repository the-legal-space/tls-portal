"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "./account-actions";
import { courtDateWithout } from "./court";
import { toNigerianPhone } from "./phone";
import { store } from "./sample-store";
import { lawyerSession } from "./session";

// Fixing mistakes on a case. Every action checks who is asking.

const LOGGED_OUT = "You have been logged out. Log in and try again.";
const clean = (form: FormData, name: string) => String(form.get(name) ?? "").trim().replace(/\s+/g, " ");

/** Only the case name. The client's details are changed on the client's own page. */
export async function editCase(caseId: string, _: FormState, form: FormData): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const found = store.cases.find((c) => c.id === caseId && c.firmId === me.firm.id);
  if (!found) return { error: "We could not find this case." };
  const title = clean(form, "title");
  if (!title || title.length > 200) return { error: "Enter the case name." };
  if (store.cases.some((c) => c.id !== caseId && c.clientId === found.clientId && c.title.toLowerCase() === title.toLowerCase())) {
    return { error: "This client already has a case with that name." };
  }
  if (title !== found.title) {
    found.title = title;
    store.activity.push({
      at: new Date().toISOString(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "edit_case", caseId,
    });
    revalidatePath("/", "layout");
  }
  return { done: "Saved." };
}

/** Changes the client on all their cases with this firm. There is no way to delete a client. */
export async function editClient(clientId: string, _: FormState, form: FormData): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const client = store.clients.find((c) => c.id === clientId && c.firmId === me.firm.id);
  if (!client) return { error: "We could not find this client." };

  const name = clean(form, "name");
  const phone = toNigerianPhone(clean(form, "phone"));
  if (!name || name.length > 120) return { error: "Enter the client's name." };
  if (!phone) return { error: "Enter a Nigerian phone number, such as 0803 123 4567." };
  const newPhone = phone !== client.phone;
  if (newPhone) {
    const other = store.clients.find((c) => c.firmId === me.firm.id && c.phone === phone);
    if (other) return { error: `This number is already saved for ${other.name}. Check the number.` };
    // A new number can open every case this client has with the firm.
    if (form.get("consent") !== "yes") return { error: "Tick the box to confirm the new number." };
  }

  const at = new Date().toISOString();
  const log = (action: "edit_client" | "change_client_phone") =>
    store.activity.push({ at, firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action, aboutId: clientId });
  if (name !== client.name) { client.name = name; log("edit_client"); }
  if (newPhone) {
    // The old number is shut out at once, because every page looks the number up again.
    client.phone = phone;
    client.consentedAt = at;
    log("change_client_phone");
  }
  revalidatePath("/", "layout");
  return { done: "Saved." };
}

/** Only the words. No new message is sent and no credit is used. */
export async function editUpdate(updateId: string, _: FormState, form: FormData): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const update = store.updates.find((u) => u.id === updateId);
  const found = store.cases.find((c) => c.id === update?.caseId && c.firmId === me.firm.id);
  if (!update || !found) return { error: "We could not find this update." };
  if (update.postedBy !== me.user.id && me.member.role !== "admin") {
    return { error: "Only the lawyer who posted this, or an admin, can change it." };
  }
  if (update.removedAt) return { error: "This update was removed, so it cannot be changed." };
  const body = String(form.get("body") ?? "").trim();
  if (!body) return { error: "Write a short update." };
  if (body.length > 1000) return { error: "This update is too long. Make it shorter." };
  if (body !== update.body) {
    const at = new Date().toISOString();
    // The old words are kept, so the firm can always show what the client was told.
    store.updateEdits.push({ updateId, body: update.body, editedBy: me.user.id, at });
    update.body = body;
    update.editedAt = at;
    store.activity.push({ at, firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "edit_update", caseId: found.id });
    revalidatePath("/", "layout");
  }
  return { done: "Saved." };
}

/**
 * For an update on the wrong case, or with the wrong files. The client loses the words, files
 * and voice note at once. The firm keeps all of it as a record. The credits stay used.
 */
export async function removeUpdate(updateId: string): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const update = store.updates.find((u) => u.id === updateId);
  const found = store.cases.find((c) => c.id === update?.caseId && c.firmId === me.firm.id);
  if (!update || !found) return { error: "We could not find this update." };
  if (update.postedBy !== me.user.id && me.member.role !== "admin") {
    return { error: "Only the lawyer who posted this, or an admin, can remove it." };
  }
  if (update.removedAt) return {};
  found.nextCourtDate = courtDateWithout(updateId, store.updates.filter((u) => u.caseId === found.id), found.nextCourtDate);
  const at = new Date().toISOString();
  update.removedAt = at;
  update.removedBy = me.user.id;
  // A message still waiting must not go out for an update that is gone.
  for (const m of store.messages) if (m.updateId === updateId && m.status === "queued") m.status = "cancelled";
  store.activity.push({ at, firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "remove_update", caseId: found.id });
  revalidatePath("/", "layout");
  return {};
}
