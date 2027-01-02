import "server-only";
import { randomInt } from "node:crypto";
import { product } from "@/config/product";
import { codeText, updateSms } from "./message";
import { store } from "./sample-store";
import { clientCasePath } from "./slug";
import { firmOf } from "./members";
import { maySend, smsSettings } from "./sms-settings";

// The only file that talks to Termii. To change SMS company, change sendSms() and the report route.
// Without the settings in sms-settings.ts nothing is sent, and the sample code works.

type Sent = { ok: true; providerId: string } | { ok: false; error: string };

/** Never throws, and never logs the phone number or the words. */
async function sendSms(phone: string, text: string): Promise<Sent> {
  const settings = smsSettings();
  if (!settings || !maySend(settings, phone)) return { ok: false, error: "SMS is off for this number" };
  try {
    const response = await fetch(`${settings.url}/api/sms/send`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      // "dnd" is Termii's route for login codes and alerts. It reaches phones that block adverts.
      body: JSON.stringify({ api_key: settings.key, to: phone.slice(1), from: settings.sender, sms: text, type: "plain", channel: "dnd" }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    const answer = await response.json().catch(() => null);
    const providerId = answer?.message_id_str ?? answer?.message_id;
    if (response.ok && answer?.code === "ok" && providerId) return { ok: true, providerId: String(providerId) };
    console.error(`Termii did not take an SMS (${response.status})`);
    return { ok: false, error: `Termii answered ${response.status}` };
  } catch (error) {
    const name = error instanceof Error ? error.name : "unknown";
    console.error(`Could not reach Termii (${name})`);
    return { ok: false, error: `Could not reach Termii (${name})` };
  }
}

/** True when this phone gets real messages. Then the sample code must not work for it. */
export function smsReaches(phone: string) {
  const settings = smsSettings();
  return settings !== null && maySend(settings, phone);
}

export const newCode = () => String(randomInt(1_000_000)).padStart(6, "0");

/** The firm's name only when the page or link they came from already shows it. */
export const sendLoginCode = (phone: string, code: string, firmName: string | null) =>
  sendSms(phone, codeText(firmName ?? product.name, code));

/** Sends the saved message for an update, once. Does nothing in test mode, or if it is not waiting. */
export async function deliverUpdate(messageId: string) {
  const message = store.messages.find((m) => m.id === messageId);
  const client = store.clients.find((c) => c.id === message?.clientId);
  const update = store.updates.find((u) => u.id === message?.updateId);
  if (!message || !client || !update || message.status !== "queued" || !smsReaches(client.phone)) return;
  // Claimed before we wait for Termii, so two taps on "Try again" cannot send two.
  message.status = "sent";
  message.providerId = undefined;
  const path = clientCasePath(update.caseId, firmOf(client.firmId).slug);
  const result = await sendSms(client.phone, updateSms(message.text, smsSettings()!.address, path));
  if (result.ok) message.providerId = result.providerId;
  else Object.assign(message, { status: "failed", error: result.error });
}

/** What Termii later tells us. Once a message is delivered, a late report cannot undo it. */
export function recordReport(providerId: string, status: "delivered" | "failed") {
  const message = store.messages.find((m) => m.providerId === providerId);
  if (message?.status === "sent" || (message?.status === "failed" && status === "delivered")) message.status = status;
}

