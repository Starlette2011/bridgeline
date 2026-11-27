'use strict';

/** Flesch-Kincaid readability for English text. */
function syllables(word) {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = w.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}

function analyze(text) {
  const words = String(text).match(/[A-Za-z][A-Za-z'’-]*/g) || [];
  const sentences = Math.max(1, (String(text).match(/[^.!?\n]+[.!?]*/g) || []).filter((s) => /[A-Za-z]/.test(s)).length);
  if (!words.length) return { grade: 0, ease: 100, words: 0, sentences: 0, label: '—' };
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  const grade = 0.39 * (words.length / sentences) + 11.8 * (syl / words.length) - 15.59;
  const ease = 206.835 - 1.015 * (words.length / sentences) - 84.6 * (syl / words.length);
  const g = Math.max(0, Math.round(grade * 10) / 10);
  return { grade: g, ease: Math.round(ease), words: words.length, sentences, label: g <= 5.5 ? 'Easy' : g <= 8.5 ? 'Clear' : g <= 11 ? 'Hard' : 'Very hard' };
}

module.exports = { analyze, syllables };
