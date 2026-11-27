'use strict';

/**
 * "Clarity score" for a school message (English). Eight transparent checks that mirror
 * what makes notices easy for families to act on. Deterministic, no AI, runs in the browser.
 */
const { analyze } = require('./readability');
const { ACTION_RE, JARGON, splitSentences, findDates } = require('./heuristic');

function score(text, { today } = {}) {
  const t = String(text || '').trim();
  if (!t) return { score: 0, grade: 0, checks: [] };
  const day = /^\d{4}-\d{2}-\d{2}$/.test(today || '') ? today : new Date().toISOString().slice(0, 10);
  const r = analyze(t);
  const sentences = splitSentences(t);
  const first = sentences.slice(0, 3).join(' ');
  const needsAction = /\b(please|must|need|required|return|sign|bring|submit|pay|register|rsvp|complete)\b/i.test(t);
  const hasDate = findDates(t, day).length > 0 || /\b\d{1,2}\/\d{1,2}\b/.test(t);
  const avgWords = r.words / Math.max(1, r.sentences);
  const lower = t.toLowerCase();
  const jargon = Object.keys(JARGON).filter((k) => lower.includes(k)).length;
  const hasMoney = /\$\s?\d/.test(t);

  const checks = [
    { id: 'actionFirst', weight: 20, value: !needsAction || ACTION_RE.test(first) ? 1 : 0, label: 'Says what families must do in the first sentences', tip: 'Move the action and its deadline to the top.' },
    { id: 'deadline', weight: 15, value: !needsAction || hasDate ? 1 : 0, label: 'Gives a clear date', tip: 'Add the exact deadline, for example "by Friday, November 14".' },
    { id: 'grade', weight: 20, value: r.grade <= 6 ? 1 : r.grade <= 8 ? 0.75 : r.grade <= 10 ? 0.4 : 0, label: `Reading level: grade ${r.grade}`, tip: 'Aim for grade 6 or lower: short sentences and everyday words.' },
    { id: 'length', weight: 10, value: avgWords <= 16 ? 1 : avgWords <= 22 ? 0.5 : 0, label: `Average sentence: ${Math.round(avgWords)} words`, tip: 'Split long sentences. Aim for 16 words or fewer.' },
    { id: 'contact', weight: 10, value: /@|\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/.test(t) ? 1 : 0, label: 'Tells families who to contact', tip: 'Add a phone number or email for questions.' },
    { id: 'jargon', weight: 10, value: jargon === 0 ? 1 : jargon === 1 ? 0.5 : 0, label: jargon ? `School jargon found (${jargon})` : 'No school jargon', tip: 'Replace terms like "early release" or "IEP" with a plain explanation.' },
    { id: 'language', weight: 10, value: /interpreter|translat|your language|home language|language (help|assistance|access)/i.test(t) ? 1 : 0, label: 'Offers language help', tip: 'Add: "Need an interpreter or this notice in another language? Call the office."' },
    { id: 'help', weight: 5, value: !hasMoney || /help|waiver|reduced|financial|cannot afford|can't afford|assistance/i.test(t) ? 1 : 0, label: 'Mentions help if there is a cost', tip: 'Say who to ask if a family cannot pay.' },
  ];
  const total = checks.reduce((n, c) => n + c.weight * c.value, 0);
  return { score: Math.round(total), grade: r.grade, words: r.words, checks: checks.map((c) => ({ ...c, ok: c.value >= 0.75 })) };
}

module.exports = { score };
