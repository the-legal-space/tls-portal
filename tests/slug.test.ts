import { expect, test } from "vitest";
import { SLUG, slugFor } from "../src/lib/slug";

test("a firm's name becomes a web address the database accepts", () => {
  const free = () => false;
  expect(slugFor("ABC Chambers", free)).toBe("abc-chambers");
  expect(slugFor("  Ọlá & Sons (Nig.) Ltd ", free)).toBe("ola-sons-nig-ltd");
  for (const name of ["律师", "!!!", "a".repeat(120), `${"a".repeat(49)} b`, "<script>"]) expect(slugFor(name, free)).toMatch(SLUG);
});

test("two firms with the same name get different addresses", () => {
  const taken = new Set(["abc-chambers", "abc-chambers-2"]);
  expect(slugFor("ABC Chambers", (s) => taken.has(s))).toBe("abc-chambers-3");
});
