import { expect, test } from "vitest";
import { messageText } from "../src/lib/message";

test("a message names the firm, and says there is a court date without the date", () => {
  expect(messageText("ABC Chambers")).toBe("You have a new case update from ABC Chambers. Tap to view.");
  expect(messageText("ABC Chambers", true)).toBe("You have a new case update and a court date from ABC Chambers. Tap to view.");
});
