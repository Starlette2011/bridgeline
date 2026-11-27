'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const { redact, restore } = require('../src/redact');
const { normalizeAnalysis, isDate } = require('../src/schema');
const { extractJson } = require('../src/llm');
const { analyzeOffline, findDates, findTimes } = require('../src/heuristic');
const ICS = require('../public/js/ics');
const Read = require('../src/readability');

const TODAY = '2026-11-08';
const TRIP = `Maple Elementary School — 4th Grade Field Trip

Dear Families,

Our 4th grade classes will visit the Natural History Museum on Thursday, November 20. Buses leave school at 8:15 AM and return by 2:30 PM.

Please sign and return the attached permission slip by Friday, November 14. The cost is $12 per student, payable online or by check. Students should bring a sack lunch and wear closed-toe shoes.

Questions: Ms. Rivera, rivera@maple.example or (555) 013-2244.`;

test('redact masks and restores private details', () => {
  const text = 'Email rivera@maple.example or call (555) 013-2244. Student ID: 123456. Maria Lopez is my child.';
  const r = redact(text, ['Maria Lopez']);
  assert.ok(!r.text.includes('rivera@maple.example'));
  assert.ok(!r.text.includes('013-2244'));
  assert.ok(!r.text.includes('123456'));
  assert.ok(!r.text.includes('Maria'));
  assert.equal(r.count, 4);
  const back = restore({ a: [r.text] }, r.map);
  assert.equal(back.a[0], text);
});

test('redact reuses the same token for the same value', () => {
  const r = redact('a@b.co and A@B.co');
  assert.equal(r.count, 1);
});

test('isDate rejects impossible dates', () => {
  assert.equal(isDate('2026-02-31'), false);
  assert.equal(isDate('2026-11-20'), true);
  assert.equal(isDate('11/20/2026'), false);
});

test('normalizeAnalysis coerces junk into a safe shape', () => {
  const a = normalizeAnalysis({
    title: 5,
    urgency: 'extreme',
    confidence: 9,
    actions: [{ task: 'Sign it', due_date: '2026-13-01', priority: 'high' }, 'not an object', { task: '' }],
    events: [{ title: 'Trip', date: '2026-11-20', start_time: '25:00' }, { title: 'No date' }],
    bring: ['lunch', { item: 'shoes' }, 7],
  });
  assert.equal(a.urgency, 'low');
  assert.equal(a.confidence, 1);
  assert.equal(a.actions.length, 1);
  assert.equal(a.actions[0].due_date, null);
  assert.equal(a.events.length, 1);
  assert.equal(a.events[0].start_time, null);
  assert.deepEqual(a.bring.map((b) => b.item), ['lunch', 'shoes', '7']);
  assert.deepEqual(normalizeAnalysis(null).actions, []);
});

test('extractJson handles fences and surrounding prose', () => {
  assert.deepEqual(extractJson('{"a":1}'), { a: 1 });
  assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(extractJson('Sure! Here you go: {"a":{"b":2}} Hope it helps.'), { a: { b: 2 } });
  assert.throws(() => extractJson('no json here'));
});

test('findDates resolves explicit, numeric and weekday dates', () => {
  assert.equal(findDates('by Friday, November 14.', TODAY)[0].iso, '2026-11-14');
  assert.equal(findDates('due 11/20/2026', TODAY)[0].iso, '2026-11-20');
  assert.equal(findDates('on 3 December', TODAY)[0].iso, '2026-12-03');
  assert.equal(findDates('on January 5', TODAY)[0].iso, '2027-01-05'); // rolls to next year
  assert.equal(findDates('by Friday', TODAY)[0].iso, '2026-11-13'); // 2026-11-08 is a Sunday
  assert.equal(findDates('no dates here', TODAY).length, 0);
});

test('findTimes parses ranges and single times', () => {
  assert.deepEqual(findTimes('from 3:30 to 7:30 PM'), { start: '15:30', end: '19:30' });
  assert.deepEqual(findTimes('buses leave at 8:15 AM'), { start: '08:15', end: null });
  assert.deepEqual(findTimes('11 to 1 PM'), { start: '11:00', end: '13:00' });
  assert.deepEqual(findTimes('nothing'), { start: null, end: null });
});

test('offline analyzer extracts actions, events, money, bring and contacts', () => {
  const a = analyzeOffline(TRIP, { today: TODAY });
  assert.equal(a.category, 'permission_slip');
  const sign = a.actions.find((x) => /permission slip/i.test(x.task));
  assert.ok(sign, 'finds the permission slip action');
  assert.equal(sign.due_date, '2026-11-14');
  assert.equal(sign.type, 'sign');
  assert.ok(a.events.some((e) => e.date === '2026-11-20'));
  assert.ok(a.money.some((m) => m.amount === '$12'));
  assert.ok(a.bring.length >= 1);
  assert.equal(a.contacts[0].email, 'rivera@maple.example');
  assert.equal(a.urgency, 'medium'); // nearest date is 6 days away
  assert.ok(a.questions_to_ask.length >= 2);
});

test('offline analyzer survives empty and odd input', () => {
  assert.doesNotThrow(() => analyzeOffline('', { today: TODAY }));
  assert.doesNotThrow(() => analyzeOffline('!!!', { today: 'bad' }));
  const a = analyzeOffline('Hello there.', { today: TODAY });
  assert.ok(a.uncertain.length >= 1);
});

test('ics builds valid all-day and timed events with reminders and escaping', () => {
  const cal = ICS.build([
    { title: 'Return slip, sign; now', date: '2026-11-14', notes: 'Line1\nLine2' },
    { title: 'Conference', date: '2026-11-18', start_time: '15:30', end_time: '19:30', location: 'Room 5' },
  ]);
  assert.match(cal, /^BEGIN:VCALENDAR\r\n/);
  assert.match(cal, /END:VCALENDAR\r\n$/);
  assert.match(cal, /DTSTART;VALUE=DATE:20261114/);
  assert.match(cal, /DTEND;VALUE=DATE:20261115/);
  assert.match(cal, /DTSTART:20261118T153000/);
  assert.match(cal, /DTEND:20261118T193000/);
  assert.match(cal, /SUMMARY:Return slip\\, sign\\; now/);
  assert.match(cal, /DESCRIPTION:Line1\\nLine2/);
  assert.equal((cal.match(/BEGIN:VALARM/g) || []).length, 4);
  for (const line of cal.split('\r\n')) assert.ok(line.length <= 75, `line too long: ${line}`);
});

test('ics rolls dates over month ends and builds google links', () => {
  assert.equal(ICS.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(ICS.addMinutes('23:30', 90), '23:59');
  const url = ICS.googleUrl({ title: 'Trip', date: '2026-11-20', start_time: '08:15' });
  assert.match(url, /^https:\/\/calendar\.google\.com\/calendar\/render\?/);
  assert.match(url, /dates=20261120T081500%2F20261120T091500/);
});

test('readability scores plain text lower than dense text', () => {
  const easy = Read.analyze('Sign the form. Bring it by Friday. It costs twelve dollars.');
  const hard = Read.analyze('Parents and guardians are required to return the completed authorization documentation notwithstanding extenuating administrative circumstances.');
  assert.ok(easy.grade < 5, `easy grade ${easy.grade}`);
  assert.ok(hard.grade > 12, `hard grade ${hard.grade}`);
  assert.equal(Read.analyze('').words, 0);
});

test('clarity score rewards clear notices and flags unclear ones', () => {
  const { score } = require('../src/clarity');
  const good = score('Please return the signed form by Friday, November 14. The trip costs $12. If you cannot afford it, ask the office for help. Need an interpreter? Call (555) 013-2244 or email office@school.example.', { today: '2026-11-11' });
  const bad = score('Pursuant to district administrative regulations, early release will occur for all matriculated students notwithstanding extenuating circumstances, and the aforementioned documentation shall be submitted at the earliest opportunity.', { today: '2026-11-11' });
  assert.ok(good.score >= 85, `good ${good.score}`);
  assert.ok(bad.score <= 55, `bad ${bad.score}`);
  assert.ok(bad.checks.some((c) => !c.ok && c.tip));
  assert.equal(score('').score, 0);
});
