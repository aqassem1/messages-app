// Local test of worker.js against an in-memory SQLite standing in for D1.
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import assert from 'node:assert';
const worker = (await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(new URL('./worker.js', import.meta.url), 'utf8')))).default;
const sql = new DatabaseSync(':memory:'); sql.exec(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
const stmt = (q, a = []) => ({bind: (...x) => stmt(q, x),
  first: async () => sql.prepare(q).get(...a) ?? null,
  all: async () => ({results: sql.prepare(q).all(...a)}),
  run: async () => ({meta: {last_row_id: Number(sql.prepare(q).run(...a).lastInsertRowid)}})});
const DB = {prepare: q => stmt(q), batch: async l => { for (const s of l) await s.run(); }};
const call = async (method, path, body, token) => {
  const r = await worker.fetch(new Request('https://x' + path, {method, body: body && JSON.stringify(body), headers: token ? {authorization: 'Bearer ' + token} : {}}), {DB});
  return [r.status, await r.json()];
};
let [s, j] = await call('POST', '/register', {email: 'a@b.co', password: '12345678', name: 'test'}); assert.equal(s, 200, JSON.stringify(j));
assert.equal((await call('POST', '/register', {email: 'a@b.co', password: '12345678'}))[0], 409);
assert.equal((await call('POST', '/login', {email: 'a@b.co', password: 'wrongpass'}))[0], 401);
[s, j] = await call('POST', '/login', {email: 'A@b.co', password: '12345678'}); assert.equal(s, 200); const t = j.token;
assert.equal((await call('GET', '/backups'))[0], 401);
const data = 'x'.repeat(1_200_000);
for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/backups', {data, count: i}, t))[0], 200);
[s, j] = await call('GET', '/backups', null, t); assert.equal(j.backups.length, 3);
assert.equal((await call('GET', '/backups/' + j.backups[0].id, null, t))[1].data, data);
const other = (await call('POST', '/register', {email: 'c@d.co', password: '12345678'}))[1].token;
assert.equal((await call('GET', '/backups/' + j.backups[0].id, null, other))[0], 404);
assert.equal((await call('DELETE', '/account', null, t))[0], 200);
assert.equal((await call('GET', '/backups', null, t))[0], 401);
console.log('server ok');
