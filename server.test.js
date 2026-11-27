'use strict';
process.env.BRIDGELINE_FORCE_DEMO = '1';
process.env.RATE_LIMIT_PER_MIN = '1000';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server');

let server;
let base;
test.before(async () => {
  server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('health reports demo mode and languages are served', async () => {
  const h = await (await fetch(base + '/api/health')).json();
  assert.equal(h.mode, 'demo');
  const langs = await (await fetch(base + '/api/languages')).json();
  assert.ok(langs.length >= 20);
  assert.ok(langs.find((l) => l.code === 'es'));
});

test('static files are served with security headers', async () => {
  const res = await fetch(base + '/');
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Bridgeline/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
});

test('path traversal is blocked', async () => {
  const res = await fetch(base + '/..%2fserver.js');
  assert.ok([403, 404].includes(res.status));
  const res2 = await fetch(base + '/%2e%2e/package.json');
  assert.ok([403, 404].includes(res2.status));
});

test('analyze works offline and validates input', async () => {
  const ok = await post('/api/analyze', { text: 'Please return the form by November 20. Cost is $5.', today: '2026-11-08' });
  assert.equal(ok.status, 200);
  const data = await ok.json();
  assert.equal(data.mode, 'demo');
  assert.equal(data.analysis.actions[0].due_date, '2026-11-20');
  assert.equal(data.analysis.money[0].amount, '$5');

  assert.equal((await post('/api/analyze', {})).status, 400);
  assert.equal((await post('/api/analyze', { file: { mediaType: 'application/pdf', data: 'AAAA' } })).status, 422);
  assert.equal((await post('/api/analyze', { file: { mediaType: 'text/html', data: 'AAAA' } })).status, 415);
});

test('reply, ask and compose work in demo mode', async () => {
  const r = await (await post('/api/reply', { intent: 'confirm', parentText: '', language: 'es' })).json();
  assert.match(r.reply.message_en, /confirm/i);

  const a = await (await post('/api/ask', { question: 'How much does it cost?', noticeText: 'The trip is Friday. The cost is $12 per student.' })).json();
  assert.equal(a.found, true);
  assert.match(a.quote, /\$12/);

  const c = await (await post('/api/compose', { message: 'Picture day is Friday.', languages: ['es', 'vi'] })).json();
  assert.equal(c.translations.length, 2);

  assert.equal((await post('/api/ask', { question: '', noticeText: 'x' })).status, 400);
  assert.equal((await post('/api/compose', { message: '' })).status, 400);
});

test('invalid json and unknown api routes are handled', async () => {
  const bad = await fetch(base + '/api/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{nope' });
  assert.equal(bad.status, 400);
  assert.equal((await fetch(base + '/api/nope')).status, 404);
});
