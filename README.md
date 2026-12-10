# Rescue #1 — Supabase RLS exposing other users' rows

![before and after test runs](docs/before-after.png)

**Symptom (as the founder would say it):** "Users can see each other's notes" / "my signup table is public".
**Root cause:** policies written to silence a 403 — `using (true)` on notes, and RLS never enabled on `profiles`, which is also granted to `anon`.
**Time to diagnose:** minutes. **Fix:** one migration (`supabase/migrations/002_fix_rls.sql`).

> This is a self-built demo repo that reproduces a very common AI-builder (Lovable/Bolt/Cursor) failure pattern. It is not a client project.

## Before / after (real Postgres via PGlite, real RLS, JWT claims set like PostgREST does)

| Check | Before (001 only) | After (001 + 002) |
|---|---|---|
| Alice lists notes | sees Alice **and Bob** | only Alice |
| Alice deletes Bob's note | **succeeds** | 0 rows affected |
| Alice inserts a note owned by Bob | **succeeds** | rejected |
| `anon` reads `profiles` (emails) | **all emails** | nothing |
| Alice reads `profiles` | everybody's | only her own |
| Alice's normal app usage | works | works |

Honest note: the original `update` policy was already correct; the test stays as a regression guard.

## Reproduce

```bash
npm install
npm run test:broken   # 5 failures  = the leak
npm test              # 8 passing   = fixed
```

## Why it happens
When a query returns 403/empty, the quickest "fix" is `using (true)`. It makes the error disappear and silently turns the table into a public one for every logged-in user. `anon` + a table without RLS is worse: the anon key ships in the browser bundle by design, so anyone can read the table.

## Prevent it
* Policies always compare `auth.uid()` to an owner column; wrap as `(select auth.uid())` for performance.
* `WITH CHECK` on insert/update so rows can't be created for or handed to someone else.
* CI check: no table in `public` with `relrowsecurity = false`; no policy containing `using (true)`.
* Never grant `anon` on tables holding personal data.
