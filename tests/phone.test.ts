import { expect, test } from "vitest";
import { checkFiles } from "../src/lib/files";
import { showPhone, toNigerianPhone } from "../src/lib/phone";

test.each(["08031234567", "0803 123 4567", "+2348031234567", "234 803 123 4567"])("%s is saved in one format", (n) => {
  expect(toNigerianPhone(n)).toBe("+2348031234567");
});
test.each(["", "0803123456", "080312345678", "+447911123456", "abc", "01234567890"])("%s is refused", (n) => {
  expect(toNigerianPhone(n)).toBeNull();
});
test("phone is shown the local way", () => expect(showPhone("+2348031234567")).toBe("0803 123 4567"));

test("only safe file types and sizes are allowed", () => {
  expect(checkFiles([{ name: "Ruling.PDF", size: 10 }])).toBeNull();
  expect(checkFiles([{ name: "page.html", size: 10 }])).toMatch(/PDF, Word/);
  expect(checkFiles([{ name: "a.pdf", size: 5_000_000 }])).toMatch(/too big/);
});
