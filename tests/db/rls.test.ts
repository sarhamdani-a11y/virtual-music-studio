import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asAnon, asUser, createTestDb, createUser, expectDenied, type TestDb } from "./helpers";

let db: TestDb;
let alice: string;
let bob: string;

beforeAll(async () => {
  db = await createTestDb();
  alice = await createUser(db, "alice@example.test");
  bob = await createUser(db, "bob@example.test", {});
});

afterAll(async () => {
  await db?.drop();
});

describe("schema guards", () => {
  it("enables RLS on every table in the public schema", async () => {
    const { rows } = await db.admin.query<{ relname: string; relrowsecurity: boolean }>(
      `select c.relname, c.relrowsecurity from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r'`,
    );
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.relrowsecurity, row.relname).toBe(true);
  });

  it("gives security definer functions a fixed search_path", async () => {
    const { rows } = await db.admin.query<{ proname: string; proconfig: string[] | null }>(
      `select p.proname, p.proconfig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.prosecdef`,
    );
    for (const row of rows)
      expect(
        row.proconfig?.some((c) => c.startsWith("search_path=")),
        row.proname,
      ).toBe(true);
  });
});

describe("new user bootstrap", () => {
  it("creates profile, settings and usage rows", async () => {
    for (const table of ["profiles", "user_settings", "usage_counters"]) {
      const key = table === "profiles" ? "id" : "user_id";
      const { rowCount } = await db.admin.query(`select 1 from public.${table} where ${key} = $1`, [alice]);
      expect(rowCount, table).toBe(1);
    }
  });

  it("records age confirmation only when the sign-up said so", async () => {
    const { rows } = await db.admin.query<{ id: string; age_confirmed_at: Date | null }>(
      "select id, age_confirmed_at from public.profiles where id = any($1)",
      [[alice, bob]],
    );
    const byId = new Map(rows.map((r) => [r.id, r.age_confirmed_at]));
    expect(byId.get(alice)).toBeInstanceOf(Date);
    expect(byId.get(bob)).toBeNull();
  });
});

describe("profiles", () => {
  it("lets a user read only their own profile", async () => {
    const rows = await asUser(db, alice, async (q) => (await q("select id from public.profiles")).rows);
    expect(rows).toEqual([{ id: alice }]);
  });

  it("silently matches zero rows when updating another user's profile", async () => {
    const count = await asUser(
      db,
      alice,
      async (q) => (await q("update public.profiles set display_name = 'hacked' where id = $1", [bob])).rowCount,
    );
    expect(count).toBe(0);
  });

  it("allows editing own display name", async () => {
    const count = await asUser(
      db,
      alice,
      async (q) => (await q("update public.profiles set display_name = 'Alice' where id = $1", [alice])).rowCount,
    );
    expect(count).toBe(1);
  });

  it("forbids editing protected columns", async () => {
    await asUser(db, alice, (q) =>
      expectDenied(q("update public.profiles set age_confirmed_at = now() where id = $1", [alice])),
    );
    await asUser(db, alice, (q) =>
      expectDenied(q("update public.profiles set id = gen_random_uuid() where id = $1", [alice])),
    );
  });

  it("forbids inserting or deleting profiles", async () => {
    await asUser(db, alice, (q) => expectDenied(q("insert into public.profiles (id) values ($1)", [alice])));
    await asUser(db, alice, (q) => expectDenied(q("delete from public.profiles where id = $1", [alice])));
  });

  it("hides all profiles from anonymous visitors", async () => {
    await asAnon(db, (q) => expectDenied(q("select * from public.profiles")));
  });
});

describe("user_settings", () => {
  it("isolates settings between users", async () => {
    const rows = await asUser(db, alice, async (q) => (await q("select user_id from public.user_settings")).rows);
    expect(rows).toEqual([{ user_id: alice }]);
  });

  it("blocks creating settings for another user", async () => {
    await asUser(db, alice, async (q) => {
      await q("delete from public.user_settings where user_id = $1", [alice]);
      await expectDenied(q("insert into public.user_settings (user_id) values ($1)", [bob]));
    });
  });

  it("blocks deleting another user's settings", async () => {
    const count = await asUser(
      db,
      alice,
      async (q) => (await q("delete from public.user_settings where user_id = $1", [bob])).rowCount,
    );
    expect(count).toBe(0);
  });

  it("enforces value constraints", async () => {
    await asUser(db, alice, async (q) => {
      await expect(
        q("update public.user_settings set theme = 'neon' where user_id = $1", [alice]),
      ).rejects.toMatchObject({ code: "23514" });
    });
  });
});

describe("plans", () => {
  it("shows public plans to anonymous visitors and hides unreleased ones", async () => {
    const ids = await asAnon(db, async (q) =>
      (await q<{ id: string }>("select id from public.plans order by sort_order")).rows.map((r) => r.id),
    );
    expect(ids).toEqual(["free", "pro"]);
  });

  it("is read-only for users", async () => {
    await asUser(db, alice, (q) => expectDenied(q("update public.plans set name = 'Free forever' where id = 'free'")));
    await asUser(db, alice, (q) =>
      expectDenied(q("insert into public.plans (id, name, limits) values ('studio', 'x', '{}')")),
    );
  });
});

describe("subscriptions and entitlements", () => {
  it("defaults to the free plan", async () => {
    const plan = await asUser(
      db,
      alice,
      async (q) => (await q<{ my_plan: string }>("select public.my_plan()")).rows[0].my_plan,
    );
    expect(plan).toBe("free");
  });

  it("does not let users grant themselves a paid plan", async () => {
    await asUser(db, alice, (q) =>
      expectDenied(
        q(
          "insert into public.subscriptions (user_id, plan_id, status, provider) values ($1, 'pro', 'active', 'manual')",
          [alice],
        ),
      ),
    );
  });

  it("does not let users modify an existing subscription", async () => {
    await db.admin.query(
      "insert into public.subscriptions (user_id, plan_id, status, provider, current_period_end) values ($1, 'pro', 'canceled', 'paddle', now() - interval '1 day')",
      [bob],
    );
    try {
      await asUser(db, bob, (q) =>
        expectDenied(q("update public.subscriptions set status = 'active' where user_id = $1", [bob])),
      );
      await asUser(db, bob, (q) =>
        expectDenied(q("update public.subscriptions set current_period_end = now() + interval '1 year'")),
      );
      await asUser(db, bob, (q) => expectDenied(q("delete from public.subscriptions where user_id = $1", [bob])));
    } finally {
      await db.admin.query("delete from public.subscriptions where user_id = $1", [bob]);
    }
  });

  it("reflects server-written subscription state, and only for the caller", async () => {
    await db.admin.query(
      "insert into public.subscriptions (user_id, plan_id, status, provider, current_period_end) values ($1, 'pro', 'active', 'paddle', now() + interval '30 days')",
      [alice],
    );
    try {
      expect(
        await asUser(db, alice, async (q) => (await q<{ my_plan: string }>("select public.my_plan()")).rows[0].my_plan),
      ).toBe("pro");
      expect(
        await asUser(db, bob, async (q) => (await q<{ my_plan: string }>("select public.my_plan()")).rows[0].my_plan),
      ).toBe("free");
      expect(await asUser(db, bob, async (q) => (await q("select * from public.subscriptions")).rowCount)).toBe(0);

      await db.admin.query(
        "update public.subscriptions set current_period_end = now() - interval '1 minute' where user_id = $1",
        [alice],
      );
      expect(
        await asUser(db, alice, async (q) => (await q<{ my_plan: string }>("select public.my_plan()")).rows[0].my_plan),
      ).toBe("free");

      await db.admin.query(
        "update public.subscriptions set status = 'canceled', current_period_end = null where user_id = $1",
        [alice],
      );
      expect(
        await asUser(db, alice, async (q) => (await q<{ my_plan: string }>("select public.my_plan()")).rows[0].my_plan),
      ).toBe("free");
    } finally {
      await db.admin.query("delete from public.subscriptions where user_id = $1", [alice]);
    }
  });

  it("is not callable by anonymous visitors", async () => {
    await asAnon(db, (q) => expectDenied(q("select public.my_plan()")));
  });
});

describe("server-only tables", () => {
  it.each(["payment_events", "audit_logs"])("denies all user access to %s", async (table) => {
    await asUser(db, alice, (q) => expectDenied(q(`select * from public.${table}`)));
    await asAnon(db, (q) => expectDenied(q(`select * from public.${table}`)));
  });

  it("rejects duplicate payment events (webhook replay)", async () => {
    await db.admin.query(
      "insert into public.payment_events (provider, event_id, event_type, payload) values ('paddle', 'evt_1', 'subscription.created', '{}')",
    );
    await expect(
      db.admin.query(
        "insert into public.payment_events (provider, event_id, event_type, payload) values ('paddle', 'evt_1', 'subscription.created', '{}')",
      ),
    ).rejects.toMatchObject({ code: "23505" });
  });

  it("lets users read but not change their usage counters", async () => {
    expect(await asUser(db, alice, async (q) => (await q("select * from public.usage_counters")).rowCount)).toBe(1);
    await asUser(db, alice, (q) =>
      expectDenied(q("update public.usage_counters set storage_bytes = 0 where user_id = $1", [alice])),
    );
  });

  it("does not let users call the bootstrap function", async () => {
    await asUser(db, alice, (q) => expectDenied(q("select public.handle_new_user()")));
  });
});

describe("account deletion", () => {
  it("cascades to every owned row and keeps the audit trail anonymised", async () => {
    const carol = await createUser(db, "carol@example.test");
    await db.admin.query("insert into public.audit_logs (actor_id, action) values ($1, 'test.event')", [carol]);
    await db.admin.query("delete from auth.users where id = $1", [carol]);
    for (const [table, key] of [
      ["profiles", "id"],
      ["user_settings", "user_id"],
      ["usage_counters", "user_id"],
      ["subscriptions", "user_id"],
    ]) {
      const { rowCount } = await db.admin.query(`select 1 from public.${table} where ${key} = $1`, [carol]);
      expect(rowCount, table).toBe(0);
    }
    const { rows } = await db.admin.query("select actor_id from public.audit_logs where action = 'test.event'");
    expect(rows).toEqual([{ actor_id: null }]);
  });
});
