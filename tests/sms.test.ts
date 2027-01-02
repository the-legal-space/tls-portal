import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const later: (() => unknown)[] = [];
const jar = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", () => ({ after: (f: () => unknown) => later.push(f), connection: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`); } }));
vi.mock("next/headers", () => ({ cookies: async () => ({
  get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined), has: (n: string) => jar.has(n),
  set: (n: string, v: string) => jar.set(n, v), delete: (n: string) => jar.delete(n),
}) }));

import { askForCode, checkCode, openLink } from "../src/lib/client-actions";
import { codeText, messageText, SMS_LENGTH, updateSms } from "../src/lib/message";
import { store } from "../src/lib/sample-store";
import { deliverUpdate, recordReport } from "../src/lib/sms";
import { maySend, smsSettings } from "../src/lib/sms-settings";
import { readReport, signatureMatches } from "../src/lib/termii-report";
import { POST } from "../src/app/api/termii/route";

const PHONE = "+2348000000001";
const LINK = "5a3f1c2e-7b4d-4e8a-9c61-000000000001";
const env = { TERMII_API_KEY: "test-key", TERMII_BASE_URL: "https://termii.test/", TERMII_SENDER_ID: "TLS Portal", PORTAL_ADDRESS: "https://portal.example.com", SMS_ONLY_TO: PHONE };
const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const runLater = async () => { for (const f of later.splice(0)) await f(); };
const fetched = vi.fn();
const bodies = () => fetched.mock.calls.map(([, init]) => JSON.parse(init.body));
const message = () => store.messages.find((m) => m.updateId === "update10")!;

beforeEach(() => {
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  vi.stubGlobal("fetch", fetched);
  vi.spyOn(console, "error").mockImplementation(() => {});
  let n = 0;
  fetched.mockReset().mockImplementation(async () => Response.json({ code: "ok", message_id: `id${++n}`, message_id_str: `id${n}` }));
  store.codes.clear(); jar.clear(); later.length = 0;
  Object.assign(message(), { status: "queued", providerId: undefined, error: undefined });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("settings", () => {
  test("anything missing or unsafe turns SMS off", () => {
    expect(smsSettings(env)).not.toBeNull();
    for (const k of ["TERMII_API_KEY", "TERMII_BASE_URL", "TERMII_SENDER_ID", "PORTAL_ADDRESS"]) expect(smsSettings({ ...env, [k]: undefined })).toBeNull();
    expect(smsSettings({ ...env, TERMII_BASE_URL: "http://termii.test" })).toBeNull();
    expect(smsSettings({ ...env, TERMII_SENDER_ID: "TLS Portal Nigeria" })).toBeNull();
    // Termii picks the name on its quick route, and it may have a hyphen.
    expect(smsSettings({ ...env, TERMII_SENDER_ID: "My-Alert" })?.sender).toBe("My-Alert");
  });
  test("only our test phones, until SMS_LIVE is yes", () => {
    expect(maySend(smsSettings(env)!, "+2348000000002")).toBe(false);
    expect(maySend(smsSettings({ ...env, SMS_LIVE: "true" })!, "+2348000000002")).toBe(false);
    expect(maySend(smsSettings({ ...env, SMS_LIVE: "yes" })!, "+2348000000002")).toBe(true);
  });
});

test("the words fit one SMS and have no costly letters", () => {
  const sms = updateSms(messageText("ABC Chambers", true), env.PORTAL_ADDRESS, `/c/${LINK}?firm=abc-chambers`);
  expect(sms).toBe(`You have a new case update and a court date from ABC Chambers. Tap to view. portal.example.com/c/${LINK}?firm=abc-chambers`);
  const long = updateSms(messageText("Ọlá’s & Sons", true), env.PORTAL_ADDRESS, `/c/${LINK}?firm=${"a".repeat(50)}`);
  expect(long.length).toBeLessThanOrEqual(SMS_LENGTH);
  expect(long).toMatch(/Olas & Sons/);
  expect(long).not.toMatch(/firm=/);
  expect(codeText("ABC Chambers", "012345")).toMatch(/code is 012345\./);
});

describe("updates", () => {
  test("one waiting message is sent once, even if asked twice", async () => {
    await Promise.all([deliverUpdate(message().id), deliverUpdate(message().id)]);
    expect(bodies()).toHaveLength(1);
    expect(fetched.mock.calls[0][0]).toBe("https://termii.test/api/sms/send");
    expect(bodies()[0]).toMatchObject({ to: "2348000000001", from: "TLS Portal", channel: "dnd", type: "plain" });
    expect(message()).toMatchObject({ status: "sent", providerId: "id1" });
  });
  test("a refusal or no answer shows as not delivered", async () => {
    fetched.mockResolvedValueOnce(Response.json({ message: "Insufficient balance" }, { status: 400 }));
    await deliverUpdate(message().id);
    expect(message().status).toBe("failed");
    message().status = "queued";
    fetched.mockRejectedValueOnce(new TypeError("down"));
    await deliverUpdate(message().id);
    expect(message().status).toBe("failed");
  });
  test("nothing goes out without settings, or for a cancelled message", async () => {
    message().status = "cancelled";
    await deliverUpdate(message().id);
    message().status = "queued";
    vi.stubEnv("TERMII_API_KEY", "");
    await deliverUpdate(message().id);
    expect(fetched).not.toHaveBeenCalled();
    expect(message().status).toBe("queued");
  });
});

describe("login codes", () => {
  const sentCode = () => /code is (\d{6})/.exec(bodies().at(-1)!.sms)![1];

  test("opening a link sends one code, and only that code works", async () => {
    await openLink(LINK); await openLink(LINK); await runLater();
    expect(bodies()).toHaveLength(1);
    expect(bodies()[0].sms).toMatch(/^Your ABC Chambers login code/);
    const real = sentCode();
    if (real !== "123456") expect((await checkCode(LINK, {}, form({ code: "123456" }))).error).toMatch(/not correct/);
    await expect(checkCode(LINK, {}, form({ code: real }))).rejects.toThrow(`redirect /c/${LINK}`);
  });
  test("with no code sent, the sample code does not open a real phone's case", async () => {
    expect((await checkCode(LINK, {}, form({ code: "123456" }))).error).toMatch(/not correct/);
  });
  test("typing a number sends a code only to a client of that firm", async () => {
    await expect(askForCode({}, form({ phone: "0800 000 0001", firm: "delta-legal" }))).rejects.toThrow("/f/delta-legal/code");
    await runLater();
    expect(fetched).not.toHaveBeenCalled();
    store.codes.clear();
    await expect(askForCode({}, form({ phone: "0800 000 0001", firm: "abc-chambers" }))).rejects.toThrow("/f/abc-chambers/code");
    await runLater();
    expect(bodies()).toHaveLength(1);
  });
  test("a made up link or unknown number gets no SMS and the same answer", async () => {
    expect(await openLink("made-up")).toEqual(await openLink(LINK));
    await expect(askForCode({}, form({ phone: "0809 999 9999" }))).rejects.toThrow("/client/code");
    await runLater();
    expect(bodies()).toHaveLength(1);
  });
  test("other phones still use the sample code", async () => {
    const other = LINK.replace(/1$/, "3");
    await openLink(other); await runLater();
    expect(fetched).not.toHaveBeenCalled();
    await expect(checkCode(other, {}, form({ code: "123456" }))).rejects.toThrow(`redirect /c/${other}`);
  });
});

describe("delivery reports", () => {
  const sign = (body: string, secret = "shh") => createHmac("sha512", secret).update(body).digest("hex");
  const post = (body: string, signature: string) => POST(new Request("https://x.test/api/termii", { method: "POST", body, headers: { "x-termii-signature": signature } }));

  test("reads Termii's words", () => {
    const read = (status: string) => readReport(JSON.stringify({ message_id: "1", status }))?.status;
    expect(read("DELIVERED")).toBe("delivered");
    for (const s of ["DND Active on Phone Number", "Message Failed", "Rejected", "Expired"]) expect(read(s)).toBe("failed");
    expect(read("Message Sent")).toBeUndefined();
    expect(readReport("nonsense")).toBeNull();
    expect(readReport("null")).toBeNull();
    expect(signatureMatches("a", null, "shh")).toBe(false);
  });
  test("only a signed report counts, and a late failure cannot undo a delivery", async () => {
    await deliverUpdate(message().id);
    const body = JSON.stringify({ message_id: "id1", status: "DELIVERED" });
    expect((await post(body, sign(body))).status).toBe(404);
    vi.stubEnv("TERMII_SECRET_KEY", "shh");
    expect((await post(body, sign(body, "wrong"))).status).toBe(401);
    expect(message().status).toBe("sent");
    expect((await post(body, sign(body))).status).toBe(200);
    expect(message().status).toBe("delivered");
    recordReport("id1", "failed");
    expect(message().status).toBe("delivered");
  });
});
