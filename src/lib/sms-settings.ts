// Kept apart from sending, so the rules can be tested. Keys live in environment variables only.

export type SmsSettings = { url: string; key: string; sender: string; address: string; live: boolean; only: string[] };
type Env = Record<string, string | undefined>;

/**
 * Null means nothing is sent.
 *   TERMII_API_KEY      from the Termii dashboard
 *   TERMII_BASE_URL     from the Termii dashboard, https only
 *   TERMII_SENDER_ID    the approved name clients see, 3 to 11 characters
 *   PORTAL_ADDRESS      where this portal lives, for the link, such as https://portal.example.com
 *   SMS_ONLY_TO         your own test phones, as +234..., with commas between
 *   SMS_LIVE            "yes" sends to every client. Leave it out until launch.
 */
export function smsSettings(env: Env = process.env): SmsSettings | null {
  const url = (env.TERMII_BASE_URL ?? "").replace(/\/+$/, "");
  const address = (env.PORTAL_ADDRESS ?? "").replace(/\/+$/, "");
  const key = env.TERMII_API_KEY ?? "";
  const sender = env.TERMII_SENDER_ID ?? "";
  if (!key || !/^https:\/\/[a-z0-9.-]+$/i.test(url) || !/^https:\/\/[a-z0-9.-]+$/i.test(address) || !/^[a-z0-9 ._-]{3,11}$/i.test(sender)) return null;
  return { url, key, sender, address, live: env.SMS_LIVE === "yes", only: (env.SMS_ONLY_TO ?? "").split(",").map((p) => p.trim()).filter(Boolean) };
}

/** Anyone can open the test copy, so until launch only our own phones get messages. */
export const maySend = (settings: SmsSettings, phone: string) => settings.live || settings.only.includes(phone);
