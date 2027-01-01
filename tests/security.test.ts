import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, test } from "vitest";

// Runs the real migration on a real Postgres engine. All data is made up.

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const FIRM_A = id(1), FIRM_B = id(2);
const LAWYER_A = id(11), LAWYER_B = id(12), ADMIN_A = id(13);
const SHARED = id(21), OTHER = id(22), UNPROVEN = id(23);
const CLIENT_A1 = id(31), CLIENT_A2 = id(32), CLIENT_B1 = id(33);
const CASE_A1 = id(41), CASE_A2 = id(42), CASE_B1 = id(43);
const UPDATE_A1 = id(51);

const TABLES = [
  "firms", "firm_members", "clients", "cases", "case_clients",
  "updates", "documents", "messages", "activity_log", "firm_invites", "voice_notes", "notices_read", "update_edits", "payments",
];
const SERVER_ONLY = ["firm_records", "platform_staff"];

const db = new PGlite();

/** Run one statement as a signed in user. Every change is rolled back. */
async function as(user: string | null, sql: string) {
  let rows: Record<string, unknown>[] = [];
  await db.transaction(async (tx) => {
    await tx.query("select set_config('test.uid', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    rows = (await tx.query<Record<string, unknown>>(sql)).rows;
    await tx.rollback();
  });
  return rows;
}

beforeAll(async () => {
  // The parts of Supabase the migration relies on, including its habit of
  // giving every role full access to new tables.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key, phone text, phone_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    create table storage.buckets (id text primary key, name text, public boolean);
    alter default privileges in schema public
      grant all on tables to anon, authenticated, service_role;
  `);
  for (const file of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  await db.exec(`
    insert into auth.users values
      ('${LAWYER_A}', null, null), ('${LAWYER_B}', null, null), ('${ADMIN_A}', null, null),
      ('${SHARED}', '2348000000001', now()), ('${OTHER}', '2348000000002', now()),
      ('${UNPROVEN}', '2348000000002', null);
    insert into firms (id, name, slug, status) values
      ('${FIRM_A}', 'Firm A', 'firm-a', 'approved'), ('${FIRM_B}', 'Firm B', 'firm-b', 'approved');
    insert into firm_records (firm_id, contact_name, contact_email, contact_phone, enrolment_number) values
      ('${FIRM_A}', 'x', 'x', 'x', 'x');
    insert into firm_members (firm_id, user_id, full_name, role) values
      ('${FIRM_A}', '${LAWYER_A}', 'Lawyer A', 'lawyer'),
      ('${FIRM_A}', '${ADMIN_A}', 'Admin A', 'admin'),
      ('${FIRM_B}', '${LAWYER_B}', 'Lawyer B', 'admin');
    insert into clients (id, firm_id, name, phone, consented_at) values
      ('${CLIENT_A1}', '${FIRM_A}', 'Shared', '+2348000000001', now()),
      ('${CLIENT_A2}', '${FIRM_A}', 'Other', '+2348000000002', now()),
      ('${CLIENT_B1}', '${FIRM_B}', 'Shared', '+2348000000001', now());
    insert into cases (id, firm_id, title) values
      ('${CASE_A1}', '${FIRM_A}', 'A1'), ('${CASE_A2}', '${FIRM_A}', 'A2'),
      ('${CASE_B1}', '${FIRM_B}', 'B1');
    insert into case_clients (case_id, client_id, firm_id) values
      ('${CASE_A1}', '${CLIENT_A1}', '${FIRM_A}'), ('${CASE_A2}', '${CLIENT_A2}', '${FIRM_A}'),
      ('${CASE_B1}', '${CLIENT_B1}', '${FIRM_B}');
    insert into updates (id, firm_id, case_id, body, posted_by, credits) values
      ('${UPDATE_A1}', '${FIRM_A}', '${CASE_A1}', 'a1', '${LAWYER_A}', 70),
      (gen_random_uuid(), '${FIRM_A}', '${CASE_A2}', 'a2', '${LAWYER_A}', 70),
      (gen_random_uuid(), '${FIRM_B}', '${CASE_B1}', 'b1', '${LAWYER_B}', 70);
    insert into documents (firm_id, case_id, name, file_path, uploaded_by) values
      ('${FIRM_A}', '${CASE_A1}', 'a1', '${FIRM_A}/${CASE_A1}/x', '${LAWYER_A}'),
      ('${FIRM_A}', '${CASE_A2}', 'a2', '${FIRM_A}/${CASE_A2}/x', '${LAWYER_A}'),
      ('${FIRM_B}', '${CASE_B1}', 'b1', '${FIRM_B}/${CASE_B1}/x', '${LAWYER_B}');
    insert into voice_notes (firm_id, case_id, update_id, seconds, file_path)
      select firm_id, case_id, id, 60, firm_id || '/' || case_id || '/' || body from updates;
    insert into update_edits (firm_id, update_id, body)
      select firm_id, id, 'before' from updates;
    insert into notices_read (firm_id, user_id, key) values
      ('${FIRM_A}', '${ADMIN_A}', 'a'), ('${FIRM_A}', '${LAWYER_A}', 'b'), ('${FIRM_B}', '${LAWYER_B}', 'c');
    insert into messages (firm_id, client_id, type, channel, update_id) values
      ('${FIRM_A}', '${CLIENT_A1}', 'new_update', 'whatsapp', '${UPDATE_A1}');
    insert into payments (firm_id, kind, plan_id, months, credits, amount_naira, started_by) values
      ('${FIRM_A}', 'plan', 'firm', 1, 200, 15000, '${ADMIN_A}'), ('${FIRM_B}', 'plan', 'solo', 1, 80, 7500, '${LAWYER_B}');
    insert into firm_invites (firm_id, email, token_hash, invited_by) values
      ('${FIRM_A}', 'new@a.test', 'hash-a', '${ADMIN_A}'), ('${FIRM_B}', 'new@b.test', 'hash-b', '${LAWYER_B}');
    insert into activity_log (firm_id, actor_type, action) values
      ('${FIRM_A}', 'system', 'test'), ('${FIRM_B}', 'system', 'test');
  `);
}, 60_000);

describe("firms are kept apart", () => {
  test.each(TABLES)("firm A sees no firm B rows in %s", async (table) => {
    const key = table === "firms" ? "id" : "firm_id";
    const rows = await as(ADMIN_A, `select ${key} as firm from ${table}`);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.firm === FIRM_A)).toBe(true);
  });

  test("firm A cannot add a case to firm B", async () => {
    await expect(
      as(LAWYER_A, `insert into cases (firm_id, title) values ('${FIRM_B}', 'x')`),
    ).rejects.toThrow(/row-level security/);
  });

  test("firm A cannot post on a firm B case, even with its own firm id", async () => {
    await expect(
      db.exec(`insert into updates (firm_id, case_id, body, posted_by, credits)
        values ('${FIRM_A}', '${CASE_B1}', 'x', '${LAWYER_A}', 70)`),
    ).rejects.toThrow(/foreign key/);
  });

  test("firm A cannot link a firm B client to its case", async () => {
    await expect(
      as(LAWYER_A, `insert into case_clients (case_id, client_id, firm_id)
        values ('${CASE_A1}', '${CLIENT_B1}', '${FIRM_A}')`),
    ).rejects.toThrow(/foreign key/);
  });

  test("editing or deleting firm B rows changes nothing", async () => {
    expect(await as(LAWYER_A, `update cases set title = 'x' where id = '${CASE_B1}' returning id`)).toEqual([]);
    expect(await as(LAWYER_A, `delete from documents where firm_id = '${FIRM_B}' returning id`)).toEqual([]);
  });

  test("a case cannot be moved to another firm", async () => {
    await expect(
      as(LAWYER_A, `update cases set firm_id = '${FIRM_B}' where id = '${CASE_A1}'`),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("lawyers", () => {
  test("can add a case, post an update and set a court date in their firm", async () => {
    expect(await as(LAWYER_A, `insert into cases (firm_id, title) values ('${FIRM_A}', 'x') returning id`)).toHaveLength(1);
    expect(await as(LAWYER_A, `update cases set next_court_date = '2030-01-01' where id = '${CASE_A1}' returning id`)).toHaveLength(1);
  });

  test("can conclude a case, but only with a known status", async () => {
    expect(await as(LAWYER_A, `update cases set status = 'concluded' where id = '${CASE_A1}' returning id`)).toHaveLength(1);
    await expect(as(LAWYER_A, `update cases set status = 'x' where id = '${CASE_A1}'`)).rejects.toThrow(/check constraint/);
  });

  test("cannot attach a file to an update on a different case", async () => {
    const add = (caseId: string) => as(LAWYER_A, `insert into documents (firm_id, case_id, update_id, name, file_path, uploaded_by)
      values ('${FIRM_A}', '${caseId}', '${UPDATE_A1}', 'f', '${FIRM_A}/${caseId}/y', '${LAWYER_A}') returning id`);
    expect(await add(CASE_A1)).toHaveLength(1);
    await expect(add(CASE_A2)).rejects.toThrow(/foreign key/);
  });

  test("cannot post as someone else", async () => {
    await expect(
      as(LAWYER_A, `insert into updates (firm_id, case_id, body, posted_by)
        values ('${FIRM_A}', '${CASE_A1}', 'x', '${ADMIN_A}')`),
    ).rejects.toThrow(/permission denied/);
  });

  test("cannot make themselves admin, edit the firm or read the log", async () => {
    await expect(as(LAWYER_A, `update firm_members set role = 'admin'`)).rejects.toThrow(/permission denied/);
    expect(await as(LAWYER_A, `update firms set colour = '#000000' returning id`)).toEqual([]);
    expect(await as(LAWYER_A, `select * from activity_log`)).toEqual([]);
  });

  test.each([
    ["removed", `update firm_members set status = 'removed' where user_id = '${LAWYER_A}'`],
    ["paused", `update firm_members set status = 'paused' where user_id = '${LAWYER_A}'`],
    ["in a firm that is not approved", `update firms set status = 'pending' where id = '${FIRM_A}'`],
  ])("lose all access at once when %s, even while signed in", async (_, change) => {
    const seen: number[] = [];
    await db.transaction(async (tx) => {
      const count = async () => {
        await tx.query("select set_config('test.uid', $1, true)", [LAWYER_A]);
        await tx.exec("set local role authenticated");
        for (const t of ["firms", "cases", "clients", "updates", "documents"]) {
          seen.push((await tx.query(`select * from ${t}`)).rows.length);
        }
        await tx.exec("reset role");
      };
      await count();
      await tx.query(change);
      await count();
      await tx.rollback();
    });
    expect(seen.slice(0, 5).every((n) => n > 0)).toBe(true);
    expect(seen.slice(5)).toEqual([0, 0, 0, 0, 0]);
  });

  test("an admin can change the firm's look but never its approved name", async () => {
    expect(await as(ADMIN_A, `update firms set colour = '#112233' returning id`)).toEqual([{ id: FIRM_A }]);
    await expect(as(ADMIN_A, `update firms set name = 'Famous Chambers'`)).rejects.toThrow(/permission denied/);
  });

  test("a lawyer sees and marks only their own notifications", async () => {
    expect(await as(LAWYER_A, `select key from notices_read`)).toEqual([{ key: "b" }]);
    await expect(
      as(LAWYER_A, `insert into notices_read (firm_id, user_id, key) values ('${FIRM_A}', '${ADMIN_A}', 'x')`),
    ).rejects.toThrow(/row-level security/);
  });

  test("a firm cannot approve itself", async () => {
    await expect(as(ADMIN_A, `update firms set status = 'approved'`)).rejects.toThrow(/permission denied/);
  });

  test("only an admin sees invites, and nobody can read or make the secret part", async () => {
    expect(await as(LAWYER_A, `select id from firm_invites`)).toEqual([]);
    await expect(as(ADMIN_A, `select token_hash from firm_invites`)).rejects.toThrow(/permission denied/);
    await expect(
      as(ADMIN_A, `insert into firm_invites (firm_id, email, token_hash, invited_by)
        values ('${FIRM_B}', 'me@a.test', 'x', '${ADMIN_A}')`),
    ).rejects.toThrow(/permission denied/);
  });

  test.each(SERVER_ONLY)("%s cannot be read by anyone signed in", async (table) => {
    await expect(as(ADMIN_A, `select * from ${table}`)).rejects.toThrow(/permission denied/);
    await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/);
  });

  test("cannot add themselves or anyone else to a firm", async () => {
    for (const user of [LAWYER_B, ADMIN_A, OTHER]) {
      await expect(
        as(user, `insert into firm_members (firm_id, user_id, full_name) values ('${FIRM_A}', '${user}', 'x')`),
      ).rejects.toThrow(/permission denied/);
    }
  });

  test("nobody can edit the activity log or messages", async () => {
    await expect(as(ADMIN_A, `delete from activity_log`)).rejects.toThrow(/permission denied/);
    await expect(as(ADMIN_A, `update messages set status = 'sent'`)).rejects.toThrow(/permission denied/);
  });
});

describe("clients", () => {
  test("nobody can delete a client, not even the firm's admin", async () => {
    for (const who of [ADMIN_A, LAWYER_A, SHARED]) {
      await expect(as(who, `delete from clients`)).rejects.toThrow(/permission denied/);
    }
  });

  test("see only their own case, updates and documents", async () => {
    expect(await as(OTHER, `select id from cases`)).toEqual([{ id: CASE_A2 }]);
    expect(await as(OTHER, `select body from updates`)).toEqual([{ body: "a2" }]);
    expect(await as(OTHER, `select name from documents`)).toEqual([{ name: "a2" }]);
    expect(await as(OTHER, `select id from clients`)).toEqual([{ id: CLIENT_A2 }]);
    expect(await as(OTHER, `select case_id from voice_notes`)).toEqual([{ case_id: CASE_A2 }]);
  });

  test("a phone used at two firms gets its own cases at both", async () => {
    const rows = await as(SHARED, `select id from cases order by title`);
    expect(rows.map((r) => r.id)).toEqual([CASE_A1, CASE_B1]);
  });

  test("a phone number that was not proven sees nothing", async () => {
    expect(await as(UNPROVEN, `select id from cases`)).toEqual([]);
  });

  test("cannot see lawyers, messages or the log", async () => {
    for (const t of ["firm_members", "messages", "activity_log", "firm_invites", "update_edits"]) {
      expect(await as(SHARED, `select id from (select firm_id as id from ${t}) x`)).toEqual([]);
    }
  });

  test("cannot post or change anything", async () => {
    await expect(
      as(OTHER, `insert into updates (firm_id, case_id, body, posted_by)
        values ('${FIRM_A}', '${CASE_A2}', 'x', '${OTHER}')`),
    ).rejects.toThrow(/permission denied/);
    expect(await as(OTHER, `update cases set title = 'x' returning id`)).toEqual([]);
    expect(await as(OTHER, `update clients set phone = '+2348000000001' returning id`)).toEqual([]);
  });
});

describe("everyone else", () => {
  test.each(TABLES)("a visitor who is not signed in cannot read %s", async (table) => {
    await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/);
  });

  test("the file buckets are private", async () => {
    expect((await db.query(`select public from storage.buckets`)).rows).toEqual([{ public: false }, { public: false }]);
  });
});

test("the same update message cannot be saved twice", async () => {
  await expect(
    db.query(`insert into messages (firm_id, client_id, type, channel, update_id)
      values ('${FIRM_A}', '${CLIENT_A1}', 'new_update', 'whatsapp', '${UPDATE_A1}')`),
  ).rejects.toThrow(/messages_one_per_update/);
});

describe("changing an update", () => {
  const change = (user: string) => as(user, `update updates set body = 'new' where id = '${UPDATE_A1}' returning body, edited_at is not null as marked`);

  test("only the lawyer who posted it, or an admin", async () => {
    expect(await change(LAWYER_A)).toEqual([{ body: "new", marked: true }]);
    expect(await change(ADMIN_A)).toEqual([{ body: "new", marked: true }]);
    for (const other of [LAWYER_B, SHARED, OTHER]) expect(await change(other)).toEqual([]);
    expect(await as(LAWYER_A, `update updates set body = 'x' where posted_by <> '${LAWYER_A}' returning id`)).toEqual([]);
  });

  test("only the words can change", async () => {
    for (const set of [`posted_by = '${ADMIN_A}'`, `case_id = '${CASE_A2}'`, "created_at = now()", "edited_at = null", "credits = 1"]) {
      await expect(as(LAWYER_A, `update updates set ${set} where id = '${UPDATE_A1}'`)).rejects.toThrow(/permission denied/);
    }
  });

  test("the old words are kept for the firm, and clients never see them", async () => {
    await db.transaction(async (tx) => {
      const be = async (user: string) => {
        await tx.query("select set_config('test.uid', $1, true)", [user]);
        await tx.exec("set local role authenticated");
      };
      await be(LAWYER_A);
      await tx.query(`update updates set body = 'new' where id = '${UPDATE_A1}'`);
      const old = async () => (await tx.query(`select body, edited_by from update_edits where body <> 'before'`)).rows;
      expect(await old()).toEqual([{ body: "a1", edited_by: LAWYER_A }]);
      for (const other of [SHARED, LAWYER_B]) {
        await be(other);
        expect(await old()).toEqual([]);
      }
      await tx.rollback();
    });
    await expect(as(ADMIN_A, `delete from update_edits`)).rejects.toThrow(/permission denied/);
  });
});

describe("a removed update", () => {
  /** Removes client A1's update with a file on it, then asks as each person. Rolled back after. */
  async function afterRemoval(check: (ask: (user: string, sql: string) => Promise<unknown[]>) => Promise<void>) {
    await db.transaction(async (tx) => {
      await tx.exec(`
        insert into documents (firm_id, case_id, update_id, name, file_path, uploaded_by)
          values ('${FIRM_A}', '${CASE_A1}', '${UPDATE_A1}', 'wrong file', '${FIRM_A}/${CASE_A1}/wrong', '${LAWYER_A}');
        update updates set removed_at = now(), removed_by = '${LAWYER_A}' where id = '${UPDATE_A1}';`);
      await check(async (user, sql) => {
        await tx.query("select set_config('test.uid', $1, true)", [user]);
        await tx.exec("set local role authenticated");
        return (await tx.query(sql)).rows;
      });
      await tx.rollback();
    });
  }

  test("its words, files and voice note are gone for the client, and the rest stays", () => afterRemoval(async (ask) => {
    expect(await ask(SHARED, "select body from updates")).toEqual([{ body: "b1" }]);
    expect(await ask(SHARED, "select name from documents order by name")).toEqual([{ name: "a1" }, { name: "b1" }]);
    expect(await ask(SHARED, "select case_id from voice_notes")).toEqual([{ case_id: CASE_B1 }]);
  }));

  test("the firm keeps all of it, and nobody can change or delete the record", () => afterRemoval(async (ask) => {
    expect(await ask(LAWYER_A, `select body from updates where id = '${UPDATE_A1}'`)).toEqual([{ body: "a1" }]);
    expect(await ask(ADMIN_A, `select name from documents where name = 'wrong file'`)).toHaveLength(1);
    expect(await ask(ADMIN_A, `update updates set body = 'x' where id = '${UPDATE_A1}' returning id`)).toEqual([]);
    expect(await ask(ADMIN_A, `delete from documents where name = 'wrong file' returning id`)).toEqual([]);
  }));

  test("only the server can remove one or bring it back", async () => {
    await expect(as(ADMIN_A, `update updates set removed_at = null`)).rejects.toThrow(/permission denied/);
    await expect(as(ADMIN_A, `delete from updates`)).rejects.toThrow(/permission denied/);
  });
});

describe("voice notes", () => {
  test("only the server posts an update, so nobody can skip the plan or the cost", async () => {
    for (const user of [LAWYER_A, ADMIN_A]) {
      await expect(
        as(user, `insert into updates (firm_id, case_id, body, posted_by) values ('${FIRM_A}', '${CASE_A1}', 'x', '${user}')`),
      ).rejects.toThrow(/permission denied/);
    }
  });

  test("only the server can add, change or delete one", async () => {
    for (const sql of [
      `insert into voice_notes (firm_id, case_id, update_id, seconds, file_path) values ('${FIRM_A}', '${CASE_A1}', '${UPDATE_A1}', 5, 'x')`,
      `update voice_notes set seconds = 1`,
      `delete from voice_notes`,
    ]) await expect(as(ADMIN_A, sql)).rejects.toThrow(/permission denied/);
  });

  test("cannot be longer than 5 minutes", async () => {
    await expect(db.query(`update voice_notes set seconds = 301`)).rejects.toThrow(/check constraint/);
  });
});

describe("payments", () => {
  test("an update must say what it cost", async () => {
    await expect(db.exec(`insert into updates (firm_id, case_id, body, posted_by) values ('${FIRM_A}', '${CASE_A1}', 'x', '${LAWYER_A}')`)).rejects.toThrow(/null value in column "credits"/);
  });

  test("only admins see them", async () => {
    for (const user of [LAWYER_A, SHARED, OTHER]) expect(await as(user, "select id from payments")).toEqual([]);
  });

  test("nobody signed in can add or change one", async () => {
    for (const sql of [
      `insert into payments (firm_id, kind, months, credits, amount_naira, started_by) values ('${FIRM_A}', 'credits', 0, 20, 2000, '${ADMIN_A}')`,
      "update payments set status = 'paid'", "update payments set credits = 9999", "delete from payments",
    ]) await expect(as(ADMIN_A, sql)).rejects.toThrow(/permission denied/);
  });

  test("a paid one has its dates, and then not even the server can change it", async () => {
    const pay = "update payments set status = 'paid', paid_at = now()";
    const mine = `where firm_id = '${FIRM_A}'`;
    await expect(db.exec(`${pay} ${mine}`)).rejects.toThrow(/check constraint/);
    await db.transaction(async (tx) => {
      await tx.exec(`${pay}, starts_on = '2027-01-10', ends_on = '2027-02-10' ${mine}`);
      await expect(tx.exec(`update payments set amount_naira = 1 ${mine}`)).rejects.toThrow(/cannot be changed/);
      await tx.rollback();
    });
  });
});

describe("auto renew", () => {
  const on = (firm: string, by: string) => `insert into auto_renewals (firm_id, plan_id, months, credits, amount_naira, turned_on_by, card_code) values ('${firm}', 'firm', 1, 15000, 15000, '${by}', 'secret')`;
  test("only the firm's admins see it, nobody sees the card code, and only the server changes it", async () => {
    await db.exec(on(FIRM_A, ADMIN_A));
    await db.exec(on(FIRM_B, LAWYER_B));
    expect(await as(ADMIN_A, "select firm_id from auto_renewals")).toEqual([{ firm_id: FIRM_A }]);
    for (const user of [LAWYER_A, SHARED, OTHER]) expect(await as(user, "select firm_id from auto_renewals")).toEqual([]);
    for (const sql of ["select card_code from auto_renewals", "delete from auto_renewals", "update auto_renewals set amount_naira = 1"]) {
      await expect(as(ADMIN_A, sql)).rejects.toThrow(/permission denied/);
    }
    await expect(as(null, "select firm_id from auto_renewals")).rejects.toThrow(/permission denied/);
  });
  test("a firm cannot be charged twice for the same day", async () => {
    const charge = `insert into payments (firm_id, kind, plan_id, months, credits, amount_naira, started_by, auto_renew, auto_for) values ('${FIRM_A}', 'plan', 'firm', 1, 15000, 15000, '${ADMIN_A}', true, '2027-02-10')`;
    await db.exec(charge);
    await expect(db.exec(charge)).rejects.toThrow(/one_auto_renew/);
  });
});
