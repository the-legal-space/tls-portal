import { expect, test } from "vitest";
import { matchesClient } from "../src/lib/find-client";

const client = { name: "Chinedu Okafor", phone: "+2348031234567", caseTitles: ["Okafor v. Zenith Homes Ltd"] };

test("a client is found by name, case or phone number", () => {
  for (const s of ["", "  chinedu ", "OKAFOR", "zenith", "0", "0803", "0803 123 4567", "+234 803 123", "234803", "4567"]) {
    expect(matchesClient(client, s), s).toBe(true);
  }
});

test("other words and numbers do not match", () => {
  for (const s of ["musa", "0805", "9999", "zenith 0803", "+"]) expect(matchesClient(client, s), s).toBe(false);
});
