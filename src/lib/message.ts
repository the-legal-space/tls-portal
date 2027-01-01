/**
 * What the client gets on WhatsApp, or by SMS. The firm's name only. It may say there is a new
 * court date, but never the date itself or anything else about the case.
 */
export const messageText = (firmName: string, courtDate = false) =>
  `You have a new case update${courtDate ? " and a court date" : ""} from ${firmName}. Tap to view.`;
