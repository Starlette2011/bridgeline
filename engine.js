'use strict';

/**
 * Bridgeline's core logic, shared by the Node server and the browser bundle.
 * The caller supplies `ai`: { enabled(): boolean, callJson(opts): Promise<object> }.
 * That is what lets the exact same code run on a server (key in an env var) or
 * fully inside the browser on GitHub Pages (user's own key, or no key at all).
 */

const { LANGUAGES, getLanguage } = require('./languages');
const { analyzeSystem, replySystem, askSystem, composeSystem } = require('./prompts');
const { redact, restore } = require('./redact');
const { normalizeAnalysis, isDate } = require('./schema');
const { analyzeOffline } = require('./heuristic');
const { demoReply, demoAsk, demoCompose } = require('./demo');
const { extractJson } = require('./json');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const todayISO = () => new Date().toISOString().slice(0, 10);
const reasonOf = (err) => String(err && err.message ? err.message : err).slice(0, 300);

function parseLevel(v) {
  const n = Number(v);
  return [3, 5, 8].includes(n) ? n : 5;
}

function parseFile(file) {
  if (!file || typeof file !== 'object') return null;
  const mediaType = str(file.mediaType, 40);
  const ok = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
  if (!ok.includes(mediaType)) throw new HttpError(415, 'Unsupported file type. Use a JPG, PNG, WebP or PDF.');
  if (typeof file.data === 'string' && file.data.length > 8 * 1024 * 1024) throw new HttpError(413, 'That file is too large. Try a smaller photo or PDF.');
  const data = str(file.data, 8 * 1024 * 1024);
  if (!data || !/^[A-Za-z0-9+/=\s]+$/.test(data)) throw new HttpError(400, 'Invalid file data');
  return { mediaType, data: data.replace(/\s+/g, '') };
}

function createEngine({ ai }) {
  async function analyze(body = {}) {
    const today = isDate(body.today) ? body.today : todayISO();
    const lang = getLanguage(str(body.language, 8));
    const level = parseLevel(body.level);
    const text = str(body.text, 20000).trim();
    const file = parseFile(body.file);
    if (!text && !file) throw new HttpError(400, 'Please paste the notice text or add a photo.');

    if (ai.enabled()) {
      try {
        const hide = String(body.hideNames || '').split(',');
        const shouldRedact = body.redact !== false;
        const red = text && shouldRedact ? redact(text, hide) : { text, map: {}, count: 0 };
        const content = [];
        if (file) {
          content.push(
            file.mediaType === 'application/pdf'
              ? { type: 'document', source: { type: 'base64', media_type: file.mediaType, data: file.data } }
              : { type: 'image', source: { type: 'base64', media_type: file.mediaType, data: file.data } },
          );
        }
        if (red.text) content.push({ type: 'text', text: `<notice>\n${red.text}\n</notice>` });
        content.push({ type: 'text', text: 'Analyze this school notice now and return the JSON.' });
        const raw = await ai.callJson({ system: analyzeSystem({ language: lang.name, level, today }), content, maxTokens: 4500 });
        const analysis = normalizeAnalysis(restore(raw, red.map));
        const sourceText = text || str(raw.source_text, 20000);
        return { mode: 'ai', analysis, source_text: sourceText, redacted: red.count };
      } catch (err) {
        console.error('[analyze] AI failed:', reasonOf(err));
        if (!text) throw new HttpError(502, `The AI service could not read this file right now (${reasonOf(err)}). Try again, or paste the text.`);
        return { mode: 'demo', fallback: true, reason: reasonOf(err), analysis: analyzeOffline(text, { today }), source_text: text, redacted: 0 };
      }
    }

    if (!text) throw new HttpError(422, 'Demo mode cannot read files here. Your browser will try OCR first; or paste the text.');
    return { mode: 'demo', analysis: analyzeOffline(text, { today }), source_text: text, redacted: 0 };
  }

  async function reply(body = {}) {
    const lang = getLanguage(str(body.language, 8));
    const parentText = str(body.parentText, 3000).trim();
    const intent = str(body.intent, 20) || 'custom';
    const notice = body.notice && typeof body.notice === 'object' ? { title: str(body.notice.title, 140), summary_en: str(body.notice.summary_en, 1500), sender: str(body.notice.sender, 140) } : null;
    if (!parentText && intent === 'custom') throw new HttpError(400, 'Write or say what you want to tell the school.');

    let reason = '';
    if (ai.enabled()) {
      try {
        const ctx = notice ? `Notice: ${notice.title}\nFrom: ${notice.sender || 'unknown'}\nSummary: ${notice.summary_en}\n` : 'No notice selected.\n';
        const content = `Parent's language: ${lang.name}\nIntent: ${intent}\nTone: ${str(body.tone, 20) || 'polite'}\n${ctx}\n<parent_message>\n${parentText || '(none: use the intent only)'}\n</parent_message>`;
        const raw = await ai.callJson({ system: replySystem(), content, maxTokens: 1500 });
        return { mode: 'ai', reply: { subject: str(raw.subject, 200), message_en: str(raw.message_en, 4000), back_translation: str(raw.back_translation, 4000), notes: str(raw.notes, 600) } };
      } catch (err) {
        reason = reasonOf(err);
        console.error('[reply] AI failed:', reason);
      }
    }
    return { mode: 'demo', ...(reason && { fallback: true, reason }), reply: demoReply({ parentText, intent, notice }) };
  }

  async function ask(body = {}) {
    const lang = getLanguage(str(body.language, 8));
    const level = parseLevel(body.level);
    const question = str(body.question, 1000).trim();
    const noticeText = str(body.noticeText, 20000);
    if (!question) throw new HttpError(400, 'Please type a question.');
    if (!noticeText) throw new HttpError(400, 'No notice to ask about.');

    let reason = '';
    if (ai.enabled()) {
      try {
        const history = (Array.isArray(body.history) ? body.history : [])
          .slice(-6)
          .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
          .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));
        // The API needs the first turn to be from the user and roles to alternate.
        while (history.length && history[0].role !== 'user') history.shift();
        const alt = history.filter((m, i) => i === 0 || m.role !== history[i - 1].role);
        const lastRole = alt.length ? alt[alt.length - 1].role : 'assistant';
        const safeHistory = lastRole === 'user' ? alt.slice(0, -1) : alt;
        const red = redact(noticeText, []);
        const content = `<notice>\n${red.text}\n</notice>\n\nQuestion: ${question}`;
        const raw = await ai.callJson({ system: askSystem({ language: lang.name, level }), content, history: safeHistory, maxTokens: 1200 });
        const out = restore({ answer: str(raw.answer, 2000), quote: str(raw.quote, 800), found: raw.found !== false }, red.map);
        return { mode: 'ai', ...out };
      } catch (err) {
        reason = reasonOf(err);
        console.error('[ask] AI failed:', reason);
      }
    }
    return { mode: 'demo', ...(reason && { fallback: true, reason }), ...demoAsk({ question, noticeText }) };
  }

  async function compose(body = {}) {
    const level = parseLevel(body.level);
    const message = str(body.message, 6000).trim();
    if (!message) throw new HttpError(400, 'Write the message you want to send.');
    const langs = (Array.isArray(body.languages) ? body.languages : [])
      .map((c) => getLanguage(str(c, 8)))
      .filter((l, i, a) => a.findIndex((x) => x.code === l.code) === i)
      .slice(0, 8);

    let reason = '';
    if (ai.enabled()) {
      try {
        const content = `Requested languages (in order): ${langs.map((l) => `${l.name} [${l.code}]`).join(', ') || 'none'}\n\n<draft>\n${message}\n</draft>`;
        const raw = await ai.callJson({ system: composeSystem({ level }), content, maxTokens: 4000 });
        const translations = (Array.isArray(raw.translations) ? raw.translations : []).slice(0, 8).map((t) => ({ code: str(t && t.code, 8), language: str(t && t.language, 40), text: str(t && t.text, 6000) })).filter((t) => t.text);
        return { mode: 'ai', subject: str(raw.subject, 200), plain_english: str(raw.plain_english, 6000), sms_en: str(raw.sms_en, 400), translations, tips: (Array.isArray(raw.tips) ? raw.tips : []).slice(0, 3).map((x) => str(x, 240)) };
      } catch (err) {
        reason = reasonOf(err);
        console.error('[compose] AI failed:', reason);
      }
    }
    return { mode: 'demo', ...(reason && { fallback: true, reason }), ...demoCompose({ message, languages: langs }) };
  }

  return { analyze, reply, ask, compose };
}

module.exports = { createEngine, HttpError, extractJson, LANGUAGES, redact, restore, clarity: require('./clarity'), readability: require('./readability') };
