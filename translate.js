/* Free translation with no API key.
   1) On-device: the browser's built-in Translator API (Chrome 138+). Private, offline, unlimited.
   2) Online fallback: MyMemory (api.mymemory.translated.net), a free service. Before anything is sent,
      emails, phone numbers, IDs and any names the user listed are swapped for neutral tokens and
      restored afterwards.
   Works in the browser (window.BLTranslate) and in Node (require) so it can be unit-tested. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BLTranslate = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const MYMEMORY = 'https://api.mymemory.translated.net/get';
  const MM_CODE = { zh: 'zh-CN', 'zh-TW': 'zh-TW', tl: 'tl-PH', ht: 'ht-HT', so: 'so-SO', am: 'am-ET', sw: 'sw-KE', ne: 'ne-NP', my: 'my-MM', pa: 'pa-IN', ur: 'ur-PK', fa: 'fa-IR', bn: 'bn-BD', hi: 'hi-IN', pt: 'pt-BR' };
  const DEVICE_CODE = { 'zh-TW': 'zh-Hant' };
  const mmCode = (c) => MM_CODE[c] || c;
  const deviceCode = (c) => DEVICE_CODE[c] || c;
  const cache = new Map();
  const deviceState = new Map(); // 'from|to' -> usable?   (remembered so a slow check only happens once)
  let deviceBroken = false;

  function decode(s) {
    return String(s)
      .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n)))
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }

  /** Splits text into pieces of at most `max` characters, preferring sentence boundaries. */
  function chunk(text, max = 450) {
    const parts = String(text).match(/[^.!?。！？\n]+[.!?。！？]*\s*/g) || [String(text)];
    const out = [];
    let cur = '';
    for (const p of parts) {
      if ((cur + p).length <= max) { cur += p; continue; }
      if (cur) out.push(cur.trim());
      cur = '';
      if (p.length <= max) { cur = p; continue; }
      for (let i = 0; i < p.length; i += max) out.push(p.slice(i, i + max).trim());
    }
    if (cur.trim()) out.push(cur.trim());
    return out.filter(Boolean);
  }

  /** Masks private details with tokens an MT engine will leave alone, and returns a restore function. */
  function protectText(text, redact, hide) {
    if (!redact) return { text, restore: (s) => s };
    const r = redact(text, hide || []);
    const keys = Object.keys(r.map);
    if (!keys.length) return { text, restore: (s) => s };
    let t = r.text;
    keys.forEach((k, i) => { t = t.split(k).join(`ZZ${i + 1}ZZ`); });
    return { text: t, restore: (s) => s.replace(/ZZ\s?(\d+)\s?ZZ/g, (m, n) => (keys[n - 1] ? r.map[keys[n - 1]] : m)) };
  }

  async function viaMyMemory(text, from, to, { email, fetchImpl }) {
    const pieces = [];
    for (const c of chunk(text)) {
      const q = new URLSearchParams({ q: c, langpair: `${mmCode(from)}|${mmCode(to)}` });
      if (email) q.set('de', email);
      let res;
      try {
        res = await fetchImpl(`${MYMEMORY}?${q.toString()}`);
      } catch {
        throw new Error('Could not reach the free translation service. Check your connection.');
      }
      if (res.status === 429) throw new Error('The free translation limit was reached. Add your email in Settings to raise it, or turn on AI.');
      if (!res.ok) throw new Error(`Translation service error (${res.status}).`);
      const d = await res.json();
      const status = Number(d.responseStatus);
      const detail = String((d.responseDetails || '') + ' ' + (d.quotaFinished ? 'QUOTA' : ''));
      if (status === 429 || /QUOTA|LIMIT|EXCEEDED/i.test(detail)) throw new Error('The free translation limit for today was reached. Add your email in Settings to raise it, or turn on AI.');
      const tr = d.responseData && d.responseData.translatedText;
      if (!tr || (status && status !== 200)) throw new Error(`Translation failed: ${detail.trim() || 'no result'}`);
      pieces.push(decode(tr));
    }
    return pieces.join(' ');
  }

  const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });

  // Only uses the on-device translator when that language pair is already installed
  // ("available"). If the model would have to be downloaded, or anything hangs, we fall
  // back to the online service instead of making the user wait.
  async function viaDevice(texts, from, to, env, timeoutMs) {
    const T = env && env.Translator;
    if (deviceBroken || !T || typeof T.create !== 'function') return null;
    const key = `${from}|${to}`;
    if (deviceState.get(key) === false) return null;
    const opts = { sourceLanguage: deviceCode(from), targetLanguage: deviceCode(to) };
    try {
      const avail = T.availability ? await withTimeout(Promise.resolve(T.availability(opts)), 3000) : 'available';
      if (avail !== 'available' && avail !== 'readily') { deviceState.set(key, false); return null; }
      const out = await withTimeout((async () => {
        const tr = await T.create(opts);
        const res = [];
        for (const t of texts) res.push(await tr.translate(t));
        return res;
      })(), timeoutMs || 15000);
      deviceState.set(key, true);
      return out;
    } catch (e) {
      deviceState.set(key, false);
      if (e && e.message === 'timeout') deviceBroken = true; // a hung translator: stop trying for this page session
      return null;
    }
  }

  /**
   * translateTexts(texts, { from, to, email, allowOnline, env, fetchImpl, redact, hide, onProgress })
   * -> { texts, engine }  engine is 'device' | 'online' | 'none'
   */
  async function translateTexts(texts, o) {
    const from = o.from || 'en';
    const to = o.to;
    const fetchImpl = o.fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    if (!to || from === to) return { texts: texts.slice(), engine: 'none' };

    const prepared = texts.map((t) => (/\p{L}{2,}/u.test(t || '') ? protectText(t, o.redact, o.hide) : null));
    const unique = [...new Set(prepared.filter(Boolean).map((p) => p.text))].filter((t) => !cache.has(`${from}|${to}|${t}`));
    let engine = 'none';

    if (unique.length) {
      const dev = await viaDevice(unique, from, to, o.env || (typeof globalThis !== 'undefined' ? globalThis : {}), o.deviceTimeoutMs);
      if (dev) {
        unique.forEach((t, i) => cache.set(`${from}|${to}|${t}`, dev[i]));
        engine = 'device';
      } else {
        if (o.allowOnline === false) throw new Error('This device cannot translate offline, and online translation is turned off in Settings.');
        if (!fetchImpl) throw new Error('No translation engine is available.');
        let done = 0;
        const queue = unique.slice();
        const worker = async () => {
          while (queue.length) {
            const t = queue.shift();
            cache.set(`${from}|${to}|${t}`, await viaMyMemory(t, from, to, { email: o.email, fetchImpl }));
            done += 1;
            if (o.onProgress) o.onProgress(done, unique.length);
          }
        };
        await Promise.all([worker(), worker(), worker()]);
        engine = 'online';
      }
    } else if (prepared.some(Boolean)) {
      engine = 'cache';
    }

    const out = texts.map((t, i) => {
      const p = prepared[i];
      if (!p) return t;
      return p.restore(cache.get(`${from}|${to}|${p.text}`) || t);
    });
    return { texts: out, engine };
  }

  return { translateTexts, chunk, decode, protectText, clearCache: () => { cache.clear(); deviceState.clear(); deviceBroken = false; } };
});
