'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http');
const { createServer } = require('./server.js');

async function run(t, provider, opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scam-'));
  const s = createServer({ provider: { ready: true, ...provider }, key: 'k', usageFile: path.join(dir, 'u.json'), ...opts });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  t.after(() => { s.close(); fs.rmSync(dir, { recursive: true }); });
  const port = s.address().port, base = `http://127.0.0.1:${port}`;
  const check = (body, headers = {}) => fetch(base + '/api/check', { method: 'POST', headers: { 'content-type': 'application/json', origin: base, ...headers }, body: JSON.stringify(body) });
  return { base, port, check };
}

test('ค้น แคช และนับโควตา', async t => {
  let calls = 0;
  const { check } = await run(t, { lookup: async () => ({ found: ++calls > 0, count: 2 }) }, { dailyLimit: 1 });
  assert.deepEqual(await (await check({ number: '1234567890' })).json(), { found: true, count: 2, left: 0 });
  assert.equal((await check({ number: '123-4-56789-0' })).status, 200);
  assert.equal(calls, 1);
  assert.equal((await check({ number: '1234567891' })).status, 429);
});
test('กดซ้ำพร้อมกันเสียเครดิตครั้งเดียว', async t => {
  let calls = 0;
  const { check } = await run(t, { lookup: async () => { calls++; await new Promise(r => setTimeout(r, 30)); return { found: false }; } });
  await Promise.all([check({ number: '1234567890' }), check({ number: '1234567890' })]);
  assert.equal(calls, 1);
});
test('คำตอบแปลกหรือล้มเหลวต้องไม่กลายเป็นไม่พบ', async t => {
  for (const lookup of [async () => ({}), async () => null, async () => { throw new Error('x'); }]) {
    const r = await (await run(t, { lookup })).check({ number: '1234567890' });
    assert.equal(r.status, 502);
    assert.equal('found' in await r.json(), false);
  }
});
test('เลขกำกวมใช้ประเภทที่ผู้ใช้เลือก', async t => {
  const seen = [];
  const { check } = await run(t, { lookup: async q => { seen.push(q.type); return { found: false }; } });
  await check({ number: '0812345678' }); await check({ number: '0812345678', type: 'account' });
  assert.deepEqual(seen, ['mobile', 'account']);
});
test('กันเว็บอื่นและไฟล์ที่ไม่ควรเปิด', async t => {
  const { check, base, port } = await run(t, { lookup: async () => ({ found: false }) });
  assert.equal((await check({ number: '1234567890' }, { origin: 'https://evil.example' })).status, 403);
  const code = await new Promise(r => http.get({ port, host: '127.0.0.1', path: '/api/status', headers: { host: 'evil.example' } }, x => { x.resume(); r(x.statusCode); }));
  assert.equal(code, 403);
  for (const p of ['/server.js', '/.usage.json', '/%2e%2e/README.md']) assert.equal((await fetch(base + p)).status, 404);
  assert.equal((await check({ number: 'abc' })).status, 400);
});
test('ไม่มีคีย์ถือว่ายังไม่พร้อม', async t => {
  const { base, check } = await run(t, {}, { key: '' });
  assert.equal((await (await fetch(base + '/api/status')).json()).ready, false);
  assert.equal((await check({ number: '1234567890' })).status, 503);
});
