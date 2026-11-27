'use strict';

const { extractJson } = require('./json');

const API_URL = process.env.ANTHROPIC_API_URL || 'https://api.anthropic.com/v1/messages';
const MODEL = () => process.env.BRIDGELINE_MODEL || 'claude-sonnet-5-5';

function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY) && process.env.BRIDGELINE_FORCE_DEMO !== '1';
}

/** Calls the Anthropic Messages API with plain fetch (no SDK, no dependencies). */
async function callClaude({ system, content, history = [], maxTokens = 3000, timeoutMs = 90000 }) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL(),
      max_tokens: maxTokens,
      system,
      messages: [...history, { role: 'user', content }],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`AI provider error ${res.status}: ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
}

async function callJson(opts) {
  return extractJson(await callClaude(opts));
}

module.exports = { aiEnabled, callClaude, callJson, extractJson, MODEL };
