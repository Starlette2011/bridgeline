'use strict';

const CATEGORIES = ['permission_slip', 'deadline', 'event', 'payment', 'health', 'policy', 'meeting', 'transportation', 'other'];
const URGENCY = ['high', 'medium', 'low'];
const ACTION_TYPES = ['sign', 'pay', 'rsvp', 'bring', 'submit', 'attend', 'online', 'other'];

const isDate = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};
const isTime = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const s = (v, max = 600) => (typeof v === 'string' ? v.trim().slice(0, max) : v == null || typeof v === 'object' ? '' : String(v).slice(0, max));
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

/** Coerces whatever the model (or the offline heuristic) returned into a safe, predictable shape. */
function normalizeAnalysis(raw) {
  const a = obj(raw);
  const conf = Number(a.confidence);
  return {
    title: s(a.title, 140) || 'School notice',
    title_en: s(a.title_en, 140),
    sender: s(a.sender, 140),
    category: CATEGORIES.includes(a.category) ? a.category : 'other',
    urgency: URGENCY.includes(a.urgency) ? a.urgency : 'low',
    detected_language: s(a.detected_language, 40),
    summary: s(a.summary, 1800),
    summary_en: s(a.summary_en, 1800),
    key_points: arr(a.key_points, 6).map((x) => s(x, 260)).filter(Boolean),
    actions: arr(a.actions, 20)
      .map((x) => {
        const o = obj(x);
        return {
          task: s(o.task, 320),
          due_date: isDate(o.due_date) ? o.due_date : null,
          due_text: s(o.due_text, 80),
          priority: URGENCY.includes(o.priority) ? o.priority : 'medium',
          type: ACTION_TYPES.includes(o.type) ? o.type : 'other',
          done: false,
        };
      })
      .filter((x) => x.task),
    events: arr(a.events, 12)
      .map((x) => {
        const o = obj(x);
        return {
          title: s(o.title, 140),
          date: isDate(o.date) ? o.date : null,
          start_time: isTime(o.start_time) ? o.start_time : null,
          end_time: isTime(o.end_time) ? o.end_time : null,
          location: s(o.location, 200),
          notes: s(o.notes, 300),
        };
      })
      .filter((x) => x.title && x.date),
    money: arr(a.money, 10)
      .map((x) => {
        const o = obj(x);
        return { amount: s(o.amount, 40), purpose: s(o.purpose, 200), due_date: isDate(o.due_date) ? o.due_date : null };
      })
      .filter((x) => x.amount),
    bring: arr(a.bring, 15)
      .map((x) => ({ item: s(typeof x === 'object' ? obj(x).item : x, 160), done: false }))
      .filter((x) => x.item),
    contacts: arr(a.contacts, 8)
      .map((x) => {
        const o = obj(x);
        return { name: s(o.name, 100), role: s(o.role, 100), email: s(o.email, 120), phone: s(o.phone, 40) };
      })
      .filter((x) => x.name || x.email || x.phone),
    glossary: arr(a.glossary, 10)
      .map((x) => {
        const o = obj(x);
        return { term: s(o.term, 80), plain: s(o.plain, 300) };
      })
      .filter((x) => x.term && x.plain),
    questions_to_ask: arr(a.questions_to_ask, 6).map((x) => s(x, 240)).filter(Boolean),
    uncertain: arr(a.uncertain, 8).map((x) => s(x, 260)).filter(Boolean),
    confidence: Number.isFinite(conf) ? Math.min(1, Math.max(0, conf)) : 0.7,
  };
}

module.exports = { normalizeAnalysis, isDate, isTime, CATEGORIES };
