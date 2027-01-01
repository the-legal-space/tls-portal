import { expect, test } from "vitest";
import { READY_LINES } from "../src/config/ready-lines";
import { matchesCase } from "../src/lib/find-case";

const c = { title: "Okafor v. Zenith Homes Ltd", clientName: "Chinedu Okafor" };

test("a case is found by its name or its client, in any order", () => {
  for (const words of ["", "  ", "zenith", "CHINEDU", "homes okafor", " zen  chin "]) expect(matchesCase(c, words)).toBe(true);
  for (const words of ["bello", "zenith bello", "v.."]) expect(matchesCase(c, words)).toBe(false);
});

test("ready lines are all different and use no dashes", () => {
  expect(new Set(READY_LINES.map((l) => l.label)).size).toBe(READY_LINES.length);
  expect(new Set(READY_LINES.map((l) => l.text)).size).toBe(READY_LINES.length);
  for (const { label, text } of READY_LINES) expect(label + text).not.toMatch(/[-–—]/);
});
