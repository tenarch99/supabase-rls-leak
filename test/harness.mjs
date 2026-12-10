// Minimal Supabase-compatible Postgres: roles + auth.uid() reading the JWT claims
// the same way PostgREST sets them. Real Postgres (PGlite/WASM), real RLS.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations');

export const ALICE = '11111111-1111-1111-1111-111111111111';
export const BOB   = '22222222-2222-2222-2222-222222222222';

export async function boot(upTo) {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
  `);
  const files = readdirSync(dir).filter(f => f.endsWith('.sql')).sort().slice(0, upTo);
  for (const f of files) await db.exec(readFileSync(path.join(dir, f), 'utf8'));
  // seed as superuser (like service_role / dashboard)
  await db.exec(`
    insert into public.profiles values ('${ALICE}','alice@example.com','Alice'),('${BOB}','bob@example.com','Bob');
    insert into public.notes(user_id,title,body) values
      ('${ALICE}','Alice: tax numbers','IBAN DE00 ...'),
      ('${BOB}','Bob: launch plan','secret roadmap');
  `);
  return db;
}

// Run `fn(query)` as a Supabase client would: role + JWT subject.
export async function as(db, role, uid, fn) {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub','${uid ?? ''}',false);`);
  try {
    return await fn(async (sql) => {
      try { return { rows: (await db.query(sql)).rows, error: null }; }
      catch (e) { return { rows: [], error: e.message }; }
    });
  } finally { await db.exec(`reset role;`); }
}
