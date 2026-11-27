'use strict';
// The browser bundle (public/js/engine.js) must match src/ and work with no Node APIs.
const fs = require('fs');
const vm = require('vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const { bundle, OUT } = require('../scripts/build-engine');

test('public/js/engine.js is up to date with src/ (run `npm run build` if this fails)', () => {
  assert.equal(fs.readFileSync(OUT, 'utf8'), bundle());
});

function load(ai) {
  const win = {};
  vm.runInNewContext(fs.readFileSync(OUT, 'utf8'), { window: win, console });
  return { win, engine: win.BLEngine.createEngine({ ai }) };
}

test('bundle runs in a bare browser-like sandbox (no require, no process)', async () => {
  const { win, engine } = load({ enabled: () => false });
  assert.equal(win.BLEngine.LANGUAGES.length, 26);
  const r = await engine.analyze({ text: 'Please sign and return the form by November 20. The cost is $12.', today: '2026-11-11' });
  assert.equal(r.mode, 'demo');
  assert.equal(r.analysis.actions[0].due_date, '2026-11-20');
  assert.equal(r.analysis.money[0].amount, '$12');
  const q = await engine.ask({ question: 'How much is it?', noticeText: 'The cost is $12 per student.' });
  assert.equal(q.found, true);
  const c = await engine.compose({ message: 'Hello', languages: ['es'] });
  assert.equal(c.translations.length, 1);
  await assert.rejects(() => engine.analyze({}), /paste the notice/i);
});

test('bundle uses the injected AI, redacts first, and reports why it fell back', async () => {
  const seen = [];
  const ai = {
    enabled: () => true,
    callJson: async (o) => {
      seen.push(JSON.stringify(o));
      if (seen.length === 1) return { title: 'T', summary: 'S', contacts: [{ name: 'X', email: o.content[0].text.match(/\[EMAIL_\d+\]/)[0] }] };
      throw new Error('Your API key was rejected (401).');
    },
  };
  const { engine } = load(ai);
  const ok = await engine.analyze({ text: 'Email teacher@school.example about it.', today: '2026-11-11' });
  assert.equal(ok.mode, 'ai');
  assert.ok(!seen[0].includes('teacher@school.example'));
  assert.equal(ok.analysis.contacts[0].email, 'teacher@school.example');
  const bad = await engine.analyze({ text: 'Return the form by November 20.', today: '2026-11-11' });
  assert.equal(bad.fallback, true);
  assert.match(bad.reason, /401/);
  const reply = await engine.reply({ intent: 'confirm' });
  assert.equal(reply.fallback, true);
});
