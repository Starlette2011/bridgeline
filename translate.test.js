'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../public/js/translate');
const { redact } = require('../src/redact');

const mmResponse = (text) => ({ ok: true, status: 200, json: async () => ({ responseStatus: 200, responseData: { translatedText: text } }) });

test('chunk keeps pieces under the limit and preserves all text', () => {
  const long = 'Sentence number one is here. '.repeat(40);
  const parts = T.chunk(long, 450);
  assert.ok(parts.every((p) => p.length <= 450));
  assert.equal(parts.join(' ').replace(/\s+/g, ' '), long.trim().replace(/\s+/g, ' '));
  assert.ok(T.chunk('x'.repeat(1000), 450).every((p) => p.length <= 450));
});

test('decode handles html entities from the service', () => {
  assert.equal(T.decode('It&#39;s &quot;ok&quot; &amp; fine'), 'It\'s "ok" & fine');
});

test('online translation masks private details and restores them', async () => {
  T.clearCache();
  const sent = [];
  const fetchImpl = async (url) => {
    const q = new URL(url).searchParams;
    sent.push(q.get('q'));
    assert.equal(q.get('langpair'), 'en|es');
    return mmResponse(q.get('q').replace('Email', 'Escriba a'));
  };
  const r = await T.translateTexts(['Email rivera@maple.example about Maria.', '$12', 'Plain sentence here.'], { from: 'en', to: 'es', fetchImpl, redact, hide: ['Maria'], env: {} });
  assert.equal(r.engine, 'online');
  assert.ok(sent.every((s) => !s.includes('rivera@maple.example') && !s.includes('Maria')));
  assert.equal(r.texts[0], 'Escriba a rivera@maple.example about Maria.');
  assert.equal(r.texts[1], '$12'); // no letters: untouched, never sent
  assert.equal(sent.length, 2);
});

test('uses the on-device translator first when available', async () => {
  T.clearCache();
  const env = { Translator: { availability: async () => 'available', create: async () => ({ translate: async (s) => `[dev] ${s}` }) } };
  let called = false;
  const r = await T.translateTexts(['Hello there'], { from: 'en', to: 'zh-TW', env, fetchImpl: async () => { called = true; } });
  assert.equal(r.engine, 'device');
  assert.equal(r.texts[0], '[dev] Hello there');
  assert.equal(called, false);
});

test('falls back online when the device cannot translate that pair', async () => {
  T.clearCache();
  const env = { Translator: { availability: async () => 'unavailable', create: async () => { throw new Error('no'); } } };
  const r = await T.translateTexts(['Good morning'], { from: 'en', to: 'vi', env, fetchImpl: async () => mmResponse('Chào buổi sáng') });
  assert.equal(r.engine, 'online');
  assert.equal(r.texts[0], 'Chào buổi sáng');
});

test('clear errors for quota, network and offline-only settings', async () => {
  T.clearCache();
  const quota = async () => ({ ok: true, status: 200, json: async () => ({ responseStatus: 200, quotaFinished: true, responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY' } }) });
  await assert.rejects(() => T.translateTexts(['Hello world'], { to: 'es', fetchImpl: quota, env: {} }), /limit/i);
  T.clearCache();
  await assert.rejects(() => T.translateTexts(['Hello world'], { to: 'es', fetchImpl: async () => { throw new Error('x'); }, env: {} }), /reach/i);
  T.clearCache();
  await assert.rejects(() => T.translateTexts(['Hello world'], { to: 'es', allowOnline: false, env: {} }), /turned off/i);
  const same = await T.translateTexts(['Hello'], { from: 'en', to: 'en' });
  assert.equal(same.engine, 'none');
});

test('results are cached so repeat translations cost nothing', async () => {
  T.clearCache();
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return mmResponse('Hola'); };
  await T.translateTexts(['Hello'], { to: 'es', fetchImpl, env: {} });
  const again = await T.translateTexts(['Hello', 'Hello'], { to: 'es', fetchImpl, env: {} });
  assert.equal(calls, 1);
  assert.deepEqual(again.texts, ['Hola', 'Hola']);
});

test('does not wait for on-device language downloads, and times out hung translators', async () => {
  T.clearCache();
  const downloading = { Translator: { availability: async () => 'downloadable', create: () => new Promise(() => {}) } };
  const r1 = await T.translateTexts(['Good morning'], { to: 'es', env: downloading, fetchImpl: async () => mmResponse('Buenos días') });
  assert.equal(r1.engine, 'online');
  T.clearCache();
  const hung = { Translator: { availability: async () => 'available', create: () => new Promise(() => {}) } };
  const r2 = await T.translateTexts(['Good evening'], { to: 'es', env: hung, deviceTimeoutMs: 50, fetchImpl: async () => mmResponse('Buenas tardes') });
  assert.equal(r2.engine, 'online');
  assert.equal(r2.texts[0], 'Buenas tardes');
});
