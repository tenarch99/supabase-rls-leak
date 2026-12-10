# supabase-rls-leak

A small Supabase notes app schema that leaks data between users, and the migration that fixes it.

![before and after test runs](docs/before-after.png)

This is a demo I put together to show a bug I keep running into in apps built with Lovable, Bolt and Cursor. It is not a client project.

## What was wrong

When a query returns a 403, the quick fix is `using (true)`. The error goes away, and every logged-in user can now read and delete everyone else's notes. The `profiles` table was worse: RLS was never turned on and `anon` had select on it, so anyone with the public anon key could list every email address.

`001_init.sql` is the schema as I found it. `002_fix_rls.sql` is the fix:

- notes: read, insert, update and delete only where `auth.uid() = user_id`, with `with check` on insert and update
- profiles: RLS on, `anon` revoked, owner-only policies

The original update policy was actually fine. The test for it stays in as a guard.

## Run it

```
npm install
npm run test:broken   # only 001 applied, 5 tests fail
npm test              # 001 + 002, all 8 pass
```

The tests run against a real Postgres in WASM (PGlite). It has a stub for `auth.uid()` that reads the JWT subject the same way PostgREST does, so row level security is actually enforced.

## Checking your own project

Look for `using (true)` in your policies, tables in `public` with RLS switched off, and any grants to `anon` on tables with personal data.
