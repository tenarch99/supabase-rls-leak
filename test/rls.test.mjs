import test from 'node:test';
import assert from 'node:assert/strict';
import { boot, as, ALICE, BOB } from './harness.mjs';

// STAGE=broken  -> only 001 applied (what the client shipped)
// STAGE=fixed   -> 001 + 002 (default)
const upTo = process.env.STAGE === 'broken' ? 1 : 2;
const db = await boot(upTo);

test('alice sees only her own notes', async () => {
  const r = await as(db, 'authenticated', ALICE, q => q('select title from public.notes'));
  assert.deepEqual(r.rows.map(x => x.title), ['Alice: tax numbers']);
});

test("alice cannot UPDATE bob's note", async () => {
  await as(db, 'authenticated', ALICE, q => q(`update public.notes set body='pwned' where user_id='${BOB}'`));
  const r = await db.query(`select body from public.notes where user_id='${BOB}'`);
  assert.equal(r.rows[0].body, 'secret roadmap');
});

test("alice cannot DELETE bob's note", async () => {
  await as(db, 'authenticated', ALICE, q => q(`delete from public.notes where user_id='${BOB}'`));
  const r = await db.query(`select count(*)::int c from public.notes where user_id='${BOB}'`);
  assert.equal(r.rows[0].c, 1);
});

test("alice cannot INSERT a note owned by bob", async () => {
  const r = await as(db, 'authenticated', ALICE, q =>
    q(`insert into public.notes(user_id,title) values ('${BOB}','planted by alice')`));
  assert.ok(r.error, 'insert for another user should be rejected');
});

test('alice cannot hand her note to bob (UPDATE ... WITH CHECK)', async () => {
  const r = await as(db, 'authenticated', ALICE, q =>
    q(`update public.notes set user_id='${BOB}' where user_id='${ALICE}'`));
  assert.ok(r.error, 'ownership change should be rejected');
});

test('anon cannot read profiles (emails)', async () => {
  const r = await as(db, 'anon', null, q => q('select email from public.profiles'));
  assert.deepEqual(r.rows, [], 'anon must not see any profile row');
});

test('authenticated alice sees only her own profile', async () => {
  const r = await as(db, 'authenticated', ALICE, q => q('select email from public.profiles'));
  assert.deepEqual(r.rows.map(x => x.email), ['alice@example.com']);
});

test('alice can still use the app: insert + read her own note', async () => {
  const w = await as(db, 'authenticated', ALICE, q =>
    q(`insert into public.notes(user_id,title) values ('${ALICE}','new note')`));
  assert.equal(w.error, null);
  const r = await as(db, 'authenticated', ALICE, q => q('select title from public.notes order by id'));
  assert.ok(r.rows.some(x => x.title === 'new note'));
});
