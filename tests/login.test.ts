import { describe, expect, test } from "vitest";
import { loginButtonCode } from "../src/lib/login-button";
import { addWrong, isLocked, LOCK_MS, MAX_WRONG_PASSWORDS, type LoginTries } from "../src/lib/login-limits";

describe("wrong passwords", () => {
  const wrong = (times: number, at = 0) => {
    let t: LoginTries | undefined;
    for (let i = 0; i < times; i++) t = addWrong(t, at);
    return t;
  };

  test("5 wrong tries lock the email for 15 minutes", () => {
    expect(isLocked(undefined, 0)).toBe(false);
    expect(isLocked(wrong(MAX_WRONG_PASSWORDS - 1), 0)).toBe(false);
    expect(isLocked(wrong(MAX_WRONG_PASSWORDS), LOCK_MS - 1)).toBe(true);
    expect(isLocked(wrong(MAX_WRONG_PASSWORDS), LOCK_MS)).toBe(false);
  });

  test("after the wait, counting starts again", () => {
    expect(addWrong(wrong(MAX_WRONG_PASSWORDS), LOCK_MS).wrong).toBe(1);
  });
});

describe("the Client Login button", () => {
  test("is one line, opens a new tab and can be read on any colour", () => {
    const dark = loginButtonCode("https://portal.example.com", "abc-chambers", "#1A56DB");
    expect(dark).toMatch(/^<a href="https:\/\/portal\.example\.com\/f\/abc-chambers" target="_blank" rel="noopener" style="[^"<>]+">Client Login<\/a>$/);
    expect(dark).toContain("color:#ffffff");
    expect(loginButtonCode("https://portal.example.com", "abc-chambers", "#FFEE00")).toContain("color:#080808");
    expect(dark).not.toMatch(/\n|script/);
  });

  test("refuses anything that could break out of the code", () => {
    expect(() => loginButtonCode('https://x"><script>', "abc", "#1A56DB")).toThrow();
    expect(() => loginButtonCode("https://x.test", "abc", 'red"onclick="')).toThrow();
    expect(() => loginButtonCode("https://x.test", 'abc"><script>', "#1A56DB")).toThrow();
  });
});
