/**
 * What the client gets on WhatsApp, or by SMS. The firm's name only. It may say there is a new
 * court date, but never the date itself or anything else about the case.
 */
export const messageText = (firmName: string, courtDate = false) =>
  `You have a new case update${courtDate ? " and a court date" : ""} from ${firmName}. Tap to view.`;

/** One SMS holds 160 plain letters. One special letter cuts that to 70, which costs more. */
export const SMS_LENGTH = 160;
export const smsSafe = (text: string) =>
  text.normalize("NFKD").replace(/[^A-Za-z0-9 .,:&()/?=-]/g, "").replace(/ +/g, " ").trim();

/** The same words as WhatsApp, and the link. An SMS has no button. Without "https://", because "//" is a special letter at Termii. */
export function updateSms(text: string, address: string, casePath: string) {
  const host = address.replace(/^https:\/\//, "");
  const full = `${smsSafe(text)} ${host}${casePath}`;
  // The firm in the link only colours the login page, so a long one can go to save a second SMS.
  return full.length <= SMS_LENGTH ? full : `${smsSafe(text)} ${host}${casePath.split("?")[0]}`;
}

export const codeText = (name: string, code: string) =>
  smsSafe(`Your ${name} login code is ${code}. It works for 5 minutes. Do not share it.`);
