'use strict';

/**
 * Reversible PII masking. Emails, phone numbers, SSN-like numbers, ID numbers and
 * any user-supplied names are swapped for tokens like [EMAIL_1] before text is sent
 * to an AI provider. The tokens are swapped back in the AI's response, so the family
 * still sees real contact details while the provider never receives them.
 */

const PATTERNS = [
  ['SSN', /\b\d{3}-\d{2}-\d{4}\b/g],
  ['EMAIL', /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g],
  ['ID', /\b(?:student\s*)?id\s*(?:#|number|no\.?|:)?\s*\d{5,}\b/gi],
  ['PHONE', /(?<![\w-])(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?![\w-])/g],
];

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function redact(text, extraTerms = []) {
  const map = {};
  const reverse = {};
  const counters = {};
  const put = (kind, value) => {
    const key = `${kind}:${value.toLowerCase()}`;
    if (reverse[key]) return reverse[key];
    counters[kind] = (counters[kind] || 0) + 1;
    const token = `[${kind}_${counters[kind]}]`;
    map[token] = value;
    reverse[key] = token;
    return token;
  };

  let out = String(text || '');
  for (const [kind, re] of PATTERNS) out = out.replace(re, (m) => put(kind, m));

  const terms = (extraTerms || [])
    .map((t) => String(t).trim())
    .filter((t) => t.length >= 2)
    .sort((a, b) => b.length - a.length)
    .slice(0, 20);
  for (const term of terms) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(term)}(?![\\p{L}\\p{N}])`, 'giu');
    out = out.replace(re, (m) => put('NAME', m));
  }
  return { text: out, map, count: Object.keys(map).length };
}

function restore(value, map) {
  if (!map || !Object.keys(map).length) return value;
  const swap = (s) => s.replace(/\[(?:SSN|EMAIL|ID|PHONE|NAME)_\d+\]/g, (tok) => (tok in map ? map[tok] : tok));
  const walk = (v) => {
    if (typeof v === 'string') return swap(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(value);
}

module.exports = { redact, restore };
