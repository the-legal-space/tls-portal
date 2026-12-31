import { describe, expect, test } from "vitest";
import { CODE_LIFE_MS, MAX_CODES_AN_HOUR, MAX_TRIES, RESEND_WAIT_MS, sendCode, tryProblem, type CodeRecord } from "../src/lib/code-limits";

const sent = (r: ReturnType<typeof sendCode>) => {
  if ("stop" in r) throw new Error(`stopped: ${r.stop}`);
  return r;
};

describe("login codes", () => {
  test("a second code must wait a minute", () => {
    const first = sent(sendCode(undefined, 0));
    expect(sendCode(first, RESEND_WAIT_MS - 1)).toEqual({ stop: "wait" });
    expect(sent(sendCode(first, RESEND_WAIT_MS)).tries).toBe(0);
  });

  test("only 5 codes an hour, then it opens again", () => {
    let r: CodeRecord | undefined;
    for (let i = 0; i < MAX_CODES_AN_HOUR; i++) r = sent(sendCode(r, i * RESEND_WAIT_MS));
    expect(sendCode(r, 10 * RESEND_WAIT_MS)).toEqual({ stop: "limit" });
    expect(sent(sendCode(r, 60 * RESEND_WAIT_MS)).sends).toHaveLength(MAX_CODES_AN_HOUR);
  });

  test("a code stops after 5 minutes or 5 tries", () => {
    const r = sent(sendCode(undefined, 0));
    expect(tryProblem(r, CODE_LIFE_MS)).toBeNull();
    expect(tryProblem(r, CODE_LIFE_MS + 1)).toMatch(/expired/);
    expect(tryProblem({ ...r, tries: MAX_TRIES }, 0)).toMatch(/Too many/);
  });
});
