import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { Client, type QueryResult, type QueryResultRow } from "pg";

/**
 * Test harness for RLS policies.
 *
 * Creates a throwaway database, loads a Supabase-compatible shim (roles,
 * auth.users, auth.uid()) and applies every migration in order. Queries can
 * then run as a specific user exactly as PostgREST does: `set local role
 * authenticated` plus JWT claims in `request.jwt.claims`.
 */

const ADMIN_URL = process.env.TEST_DATABASE_ADMIN_URL ?? "postgres://postgres:postgres@localhost:5432/postgres";
const ROOT = join(__dirname, "..", "..");

export interface TestDb {
  /** Superuser connection (bypasses RLS) for arranging fixtures. */
  admin: Client;
  name: string;
  drop: () => Promise<void>;
}

export async function createTestDb(): Promise<TestDb> {
  const name = `vms_test_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const server = new Client({ connectionString: ADMIN_URL });
  await server.connect();
  await server.query(`create database ${name}`);
  await server.end();

  const url = new URL(ADMIN_URL);
  url.pathname = `/${name}`;
  const admin = new Client({ connectionString: url.toString() });
  await admin.connect();

  await admin.query(readFileSync(join(ROOT, "tests/db/fixtures/supabase-shim.sql"), "utf8"));
  const migrationsDir = join(ROOT, "supabase/migrations");
  for (const file of readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    await admin.query(readFileSync(join(migrationsDir, file), "utf8"));
  }

  return {
    admin,
    name,
    drop: async () => {
      await admin.end();
      const s = new Client({ connectionString: ADMIN_URL });
      await s.connect();
      await s.query(`drop database if exists ${name} with (force)`);
      await s.end();
    },
  };
}

export async function createUser(
  db: TestDb,
  email: string,
  meta: Record<string, unknown> = { age_confirmed: true },
): Promise<string> {
  const { rows } = await db.admin.query<{ id: string }>(
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    [email, JSON.stringify(meta)],
  );
  return rows[0].id;
}

type Runner = <R extends QueryResultRow = QueryResultRow>(sql: string, params?: unknown[]) => Promise<QueryResult<R>>;

/**
 * Runs `fn` inside a transaction as the given API role and user, then rolls
 * back so tests never leak state. Pass userId null for the anon role.
 */
export async function asRole<T>(
  db: TestDb,
  role: "anon" | "authenticated",
  userId: string | null,
  fn: (q: Runner) => Promise<T>,
): Promise<T> {
  await db.admin.query("begin");
  try {
    await db.admin.query(`set local role ${role}`);
    const claims = userId ? { sub: userId, role } : { role };
    await db.admin.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
    const runner: Runner = (sql, params) => db.admin.query(sql, params as unknown[]);
    return await fn(runner);
  } finally {
    await db.admin.query("rollback");
  }
}

export const asUser = <T>(db: TestDb, userId: string, fn: (q: Runner) => Promise<T>) =>
  asRole(db, "authenticated", userId, fn);
export const asAnon = <T>(db: TestDb, fn: (q: Runner) => Promise<T>) => asRole(db, "anon", null, fn);

/** Asserts that a statement is rejected with a Postgres permission or RLS error. */
export async function expectDenied(promise: Promise<unknown>): Promise<void> {
  try {
    await promise;
  } catch (error) {
    const code = (error as { code?: string }).code;
    // 42501 insufficient_privilege (also raised for RLS WITH CHECK violations).
    if (code === "42501") return;
    throw error;
  }
  throw new Error("Expected the statement to be denied, but it succeeded");
}
