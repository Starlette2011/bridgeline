'use strict';

const { splitSentences } = require('./heuristic');

/** Template-based stand-ins for reply / ask / compose when no AI key is configured. English only. */

const INTENTS = {
  confirm: 'Thank you for the notice. We confirm that we received it and will follow the instructions.',
  decline: 'Thank you for the notice. Unfortunately, we are not able to take part this time.',
  question: 'Thank you for the notice. I have a question about it.',
  extension: 'Thank you for the notice. I would like to ask if we can have a little more time to finish this.',
  interpreter: 'Thank you for the notice. Could you please send future notices in our home language, or arrange an interpreter?',
  help_paying: 'Thank you for the notice. Could you tell me if there is financial help available for this cost?',
  custom: 'Thank you for the notice.',
};

function demoReply({ parentText, intent, notice }) {
  const opener = INTENTS[intent] || INTENTS.custom;
  const topic = notice && notice.title ? ` (about "${notice.title}")` : '';
  const body = parentText ? `\n\nMy message: ${parentText}` : '';
  return {
    subject: notice && notice.title ? `Re: ${notice.title}` : 'Message from a parent',
    message_en: `Hello,\n\n${opener}${topic}${body}\n\nThank you,\n[Parent name]`,
    back_translation: '',
    notes: 'Demo mode: your own words are included as written and are not translated. Add an API key for real translation.',
  };
}

function demoAsk({ question, noticeText }) {
  const words = String(question || '').toLowerCase().match(/[a-z0-9']{3,}/g) || [];
  const stop = new Set(['the', 'and', 'what', 'when', 'where', 'who', 'how', 'does', 'for', 'are', 'can', 'this', 'that', 'with', 'have', 'need']);
  const keys = words.filter((w) => !stop.has(w));
  // Everyday phrasings -> the words notices actually use.
  const SYN = [
    [/much|price|pay|fee|fees|money|afford|charge|free/, ['cost', '$', 'fee', 'pay']],
    [/when|deadline|due|date|late|day/, ['by ', 'due', 'before', 'deadline', 'january', 'february', 'march', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december']],
    [/bring|wear|pack|need|lunch|supplies/, ['bring', 'wear', 'pack', 'should', 'must']],
    [/where|location|address|place/, [' at ', 'gym', 'room', 'office', 'museum', 'school']],
    [/time|start|begin|leave|end/, ['am', 'pm', 'leave', 'begin', 'start']],
    [/sign|form|slip|return|submit/, ['sign', 'return', 'form', 'slip', 'submit']],
    [/contact|call|email|phone|talk/, ['contact', 'call', '@', 'questions']],
  ];
  const joined = words.join(' ');
  for (const [re, extra] of SYN) if (re.test(joined)) keys.push(...extra);
  const sentences = splitSentences(String(noticeText || ''));
  let best = { score: 0, text: '' };
  for (const s of sentences) {
    const lower = s.toLowerCase();
    const score = new Set(keys).size && [...new Set(keys)].reduce((n, k) => n + (lower.includes(k) ? 1 : 0), 0);
    if (score > best.score) best = { score, text: s };
  }
  if (!best.score) return { answer: 'The notice does not seem to say. Please ask the school.', quote: '', found: false };
  return { answer: `The closest part of the notice says: "${best.text}"`, quote: best.text, found: true };
}

function shortSms(text) {
  const s = splitSentences(String(text || '')).slice(0, 2).join(' ');
  return s.length > 300 ? `${s.slice(0, 297)}…` : s;
}

function demoCompose({ message, languages }) {
  return {
    subject: 'Message for families',
    plain_english: String(message || '').trim(),
    sms_en: shortSms(message),
    translations: (languages || []).map((l) => ({ code: l.code, language: l.name, text: '(Add an API key to enable translation.)' })),
    tips: ['Put the action and the deadline in the first sentence.', 'Use short sentences and everyday words.', 'Say how families can ask for an interpreter.'],
  };
}

module.exports = { demoReply, demoAsk, demoCompose, INTENTS };
