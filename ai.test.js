'use strict';
// Exercises the real AI code path against a local mock of the Anthropic Messages API,
// so redaction, prompting, parsing, fallback and validation are tested without a key.
const http = require('http');
const test = require('node:test');
const assert = require('node:assert/strict');

const calls = [];
let mockMode = 'ok';
const mock = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    const body = JSON.parse(raw);
    calls.push({ headers: req.headers, body });
    if (mockMode === 'down') {
      res.writeHead(500);
      return res.end('boom');
    }
    const system = body.system;
    const last = body.messages[body.messages.length - 1].content;
    const text = typeof last === 'string' ? last : last.map((b) => b.text || '').join('\n');
    let reply;
    if (system.includes('Analyze the school notice')) {
      const email = (text.match(/\[EMAIL_\d+\]/) || [''])[0];
      reply = '```json\n' + JSON.stringify({
        title: 'Excursión al museo', title_en: 'Museum trip', category: 'permission_slip', urgency: 'high', confidence: 0.9,
        summary: 'Firme el permiso antes del 14 de noviembre.', summary_en: 'Sign the slip before Nov 14.',
        actions: [{ task: 'Firmar el permiso', due_date: '2026-11-14', priority: 'high', type: 'sign' }],
        events: [{ title: 'Excursión', date: '2026-11-20', start_time: '08:15' }],
        contacts: [{ name: 'Ms. Rivera', email }], uncertain: ['Confirmar el costo'],
        source_text: text.includes('<notice>') ? '' : 'Transcribed text from image',
      }) + '\n```';
    } else if (system.includes('write a short, polite message')) {
      reply = JSON.stringify({ subject: 'Re: trip', message_en: 'Hello, we will attend.\n[Parent name]', back_translation: 'Hola, asistiremos.', notes: '' });
    } else if (system.includes('answer a family')) {
      reply = JSON.stringify({ answer: 'Cuesta $12.', quote: 'The cost is $12 per student.', found: true });
    } else {
      reply = 'Here you go: ' + JSON.stringify({ subject: 'S', plain_english: 'Plain.', translations: [{ code: 'es', language: 'Spanish', text: 'Sencillo.' }], tips: ['Be brief.'] });
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ content: [{ type: 'text', text: reply }] }));
  });
});

let server, base;
test.before(async () => {
  await new Promise((r) => mock.listen(0, '127.0.0.1', r));
  process.env.ANTHROPIC_API_URL = `http://127.0.0.1:${mock.address().port}/v1/messages`;
  process.env.ANTHROPIC_API_KEY = 'test-key';
  process.env.BRIDGELINE_FORCE_DEMO = '';
  process.env.RATE_LIMIT_PER_MIN = '1000';
  server = require('../server').createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => { server.close(); mock.close(); });

const post = (p, b) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });

test('health reports AI mode', async () => {
  assert.equal((await (await fetch(base + '/api/health')).json()).mode, 'ai');
});

test('analyze: private details never reach the AI and are restored in the result', async () => {
  calls.length = 0;
  const res = await (await post('/api/analyze', {
    text: 'Please sign by Nov 14. Email rivera@maple.example, call (555) 013-2244. Maria Lopez is going.',
    language: 'es', level: 3, today: '2026-11-08', hideNames: 'Maria Lopez',
  })).json();
  assert.equal(res.mode, 'ai');
  assert.equal(res.redacted, 3);
  const sent = JSON.stringify(calls[0].body);
  assert.ok(!sent.includes('rivera@maple.example') && !sent.includes('013-2244') && !sent.includes('Maria'));
  assert.equal(calls[0].headers['x-api-key'], 'test-key');
  assert.match(calls[0].body.system, /Spanish/);
  assert.match(calls[0].body.system, /2026-11-08/);
  assert.match(calls[0].body.system, /3rd-grade/);
  assert.equal(res.analysis.contacts[0].email, 'rivera@maple.example'); // restored
  assert.equal(res.analysis.actions[0].due_date, '2026-11-14');
  assert.equal(res.analysis.urgency, 'high');
  assert.equal(res.analysis.uncertain.length, 1);
});

test('analyze: images are forwarded as image blocks and transcription returned', async () => {
  calls.length = 0;
  const res = await (await post('/api/analyze', { file: { mediaType: 'image/jpeg', data: 'AAAA' }, language: 'es' })).json();
  const content = calls[0].body.messages[0].content;
  assert.equal(content[0].type, 'image');
  assert.equal(content[0].source.media_type, 'image/jpeg');
  assert.equal(res.source_text, 'Transcribed text from image');
});

test('analyze: PDFs are forwarded as document blocks', async () => {
  calls.length = 0;
  await post('/api/analyze', { file: { mediaType: 'application/pdf', data: 'AAAA' } });
  assert.equal(calls[0].body.messages[0].content[0].type, 'document');
});

test('analyze: oversized files are rejected, not truncated', async () => {
  const big = 'A'.repeat(8 * 1024 * 1024 + 4);
  const res = await post('/api/analyze', { file: { mediaType: 'image/png', data: big } });
  assert.equal(res.status, 413);
});

test('reply / ask / compose use the AI and return validated output', async () => {
  const r = await (await post('/api/reply', { parentText: 'Sí, iremos.', intent: 'confirm', language: 'es' })).json();
  assert.equal(r.mode, 'ai');
  assert.match(r.reply.message_en, /attend/);
  assert.equal(r.reply.back_translation, 'Hola, asistiremos.');

  calls.length = 0;
  const a = await (await post('/api/ask', {
    question: '¿Cuánto cuesta?', noticeText: 'The cost is $12 per student.', language: 'es',
    history: [{ role: 'assistant', content: 'stray' }, { role: 'user', content: 'Hi' }, { role: 'assistant', content: 'Hello' }, { role: 'user', content: 'dangling' }],
  })).json();
  assert.equal(a.found, true);
  assert.match(a.quote, /\$12/);
  const roles = calls[0].body.messages.map((m) => m.role);
  assert.equal(roles[0], 'user');
  assert.equal(roles[roles.length - 1], 'user');
  roles.forEach((role, i) => i && assert.notEqual(role, roles[i - 1])); // strictly alternating

  const c = await (await post('/api/compose', { message: 'Picture day Friday.', languages: ['es', 'es', 'zz'] })).json();
  assert.equal(c.mode, 'ai');
  assert.equal(c.translations[0].text, 'Sencillo.');
  assert.match(calls[calls.length - 1].body.messages[0].content, /Spanish \[es\], English \[en\]/); // dedupes; unknown code falls back
});

test('AI outage falls back to offline analysis for text, errors for files', async () => {
  mockMode = 'down';
  const ok = await (await post('/api/analyze', { text: 'Return the form by November 20.', today: '2026-11-08' })).json();
  assert.equal(ok.mode, 'demo');
  assert.equal(ok.fallback, true);
  assert.equal(ok.analysis.actions[0].due_date, '2026-11-20');
  const file = await post('/api/analyze', { file: { mediaType: 'image/png', data: 'AAAA' } });
  assert.equal(file.status, 502);
  const reply = await (await post('/api/reply', { intent: 'confirm' })).json();
  assert.equal(reply.mode, 'demo');
  mockMode = 'ok';
});
