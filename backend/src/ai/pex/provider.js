import { env } from '../../config/env.js';
import { detectLanguageHint } from './language.js';
import { providerModelId } from './registry.js';

export const mockProviderLog = [];
export const mockControl = { failNext: false };

const breaker = { failures: 0, openUntil: 0 };

function circuitOpen() {
  return Date.now() < breaker.openUntil;
}

function noteFailure() {
  breaker.failures += 1;
  if (breaker.failures >= 3) breaker.openUntil = Date.now() + 60 * 1000;
}

function noteSuccess() {
  breaker.failures = 0;
  breaker.openUntil = 0;
}

export function resetProviderCircuit() {
  breaker.failures = 0;
  breaker.openUntil = 0;
}

function mockToolForQuestion(question) {
  const q = String(question || '').toLowerCase();
  if (/follow-up banao|create a follow-up|schedule a follow-up/.test(q)) {
    return { name: 'search_customers', input: { query: '' } };
  }
  if (/note|notes|नोट|likha|लिखा/.test(q)) {
    return { name: 'search_notes_semantic', input: { query: String(question || ''), limit: 5 } };
  }
  if (/last call|call mein|कॉल में|baat hui|बात हुई/.test(q)) {
    return { name: 'get_call_summary', input: { query: String(question || '') } };
  }
  if (/problem|status|kya koi|समस्या|दिक्कत/.test(q)) {
    return { name: 'system_status', input: {} };
  }
  if (/follow|फॉलो/.test(q))
    return { name: 'list_followups', input: { range: 'today', status: 'pending' } };
  if (/miss|मिस/.test(q)) return { name: 'list_missed_calls', input: { range: 'today' } };
  if (/team|performance|टीम|प्रदर्शन/.test(q))
    return { name: 'team_performance', input: { range: 'this_week' } };
  if (/lead|customer|aaj|kitne/.test(q))
    return { name: 'dashboard_summary', input: { range: 'today' } };
  return { name: 'dashboard_summary', input: { range: 'today' } };
}

function factLine(language, summary) {
  const count =
    summary?.count ??
    summary?.followUps ??
    summary?.leads ??
    summary?.total ??
    summary?.rows?.length ??
    summary?.items?.length ??
    summary?.matches?.length ??
    0;
  const name = summary?.matches?.[0]?.name || summary?.items?.[0]?.customer || '';
  if (language === 'hi') {
    return `मुझे ${count} रिकॉर्ड मिले${name ? `। ${name}` : ''}।`;
  }
  if (language === 'hinglish') {
    return `Mujhe ${count} records mile${name ? `. ${name}` : ''}.`;
  }
  return `I found ${count} records${name ? `. ${name}` : ''}.`;
}

async function mockChat({ modelKey, effortKey, messages, tools, onTool, maxToolCalls, signal }) {
  const question = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  mockProviderLog.push({
    modelKey,
    effortKey,
    providerModelId: providerModelId(modelKey),
    maxToolCalls,
    toolNames: tools.map((t) => t.name),
  });
  if (signal?.aborted) {
    const err = new Error('aborted');
    err.code = 'ABORTED';
    throw err;
  }
  if (mockControl.failNext) {
    mockControl.failNext = false;
    const err = new Error('busy');
    err.code = 'AI_BUSY';
    throw err;
  }
  const call = mockToolForQuestion(question);
  const toolResult = await onTool(call.name, call.input);
  const summary = toolResult?.result || toolResult;
  mockProviderLog[mockProviderLog.length - 1].called = call;
  const language = detectLanguageHint(question);
  let text = factLine(language, summary);
  if (call.name === 'system_status') {
    text = summary?.problem || text;
  }
  if (call.name === 'search_notes_semantic') {
    const hit = summary?.matches?.[0];
    if (!hit) {
      text =
        language === 'hi'
          ? 'मुझे यह आपके नोट्स में नहीं मिला'
          : language === 'hinglish'
            ? 'Mujhe ye aapke notes mein nahi mila'
            : 'I could not find this in your notes';
    } else {
      text = `${hit.citation}: ${hit.excerpt}`;
    }
  }
  if (/follow-up banao|create a follow-up|schedule a follow-up/i.test(question)) {
    const customerId = summary?.matches?.[0]?.customerRef;
    if (customerId) {
      const proposed = await onTool('propose_follow_up', {
        customer_id: customerId,
        remarks: 'Follow-up suggested by Pex AI',
      });
      text = proposed?.result?.proposal
        ? `${text} I can create a follow-up for ${proposed.result.proposal.customerName}.`
        : text;
    }
  }
  return {
    text,
    inputTokens: 120,
    outputTokens: 40,
    toolCalls: 1,
  };
}

async function anthropicOnce({ model, effort, system, tools, history, signal }) {
  const timeout = AbortSignal.timeout(effort.timeoutMs);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal: combined,
    headers: {
      'content-type': 'application/json',
      'x-api-key': env.anthropicApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: effort.maxOutputTokens,
      system,
      tools,
      messages: history,
      output_config: { effort: effort.providerEffort },
    }),
  });
  if (!res.ok) {
    let providerType = '';
    try {
      const body = await res.json();
      providerType = String(body?.error?.type || body?.type || '');
    } catch {
      providerType = '';
    }
    const overloaded =
      res.status === 429 ||
      res.status === 500 ||
      res.status === 502 ||
      res.status === 503 ||
      res.status === 529;
    console.error('[Pex AI] request failed', {
      class: 'ProviderHttpError',
      status: res.status,
      message: providerType || 'provider request failed',
    });
    const err = new Error(overloaded ? 'busy' : 'failed');
    err.code = overloaded ? 'AI_BUSY' : 'AI_FAILED';
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function anthropicChat({
  modelKey,
  effort,
  messages,
  system,
  tools,
  signal,
  onTool,
  maxToolCalls,
}) {
  const model = providerModelId(modelKey);
  if (!model || !env.anthropicApiKey) {
    const err = new Error('failed');
    err.code = 'AI_CONFIG';
    throw err;
  }
  if (circuitOpen()) {
    const err = new Error('busy');
    err.code = 'AI_BUSY';
    throw err;
  }
  let inputTokens = 0;
  let outputTokens = 0;
  let toolCalls = 0;
  const history = messages.map((m) => ({ role: m.role, content: m.content }));

  try {
    for (let i = 0; i <= maxToolCalls; i += 1) {
      let data;
      let lastErr;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          data = await anthropicOnce({ model, effort, system, tools, history, signal });
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          if (err.name === 'AbortError' || signal?.aborted) throw err;
          if (!err.code) err.code = 'AI_BUSY';
          await new Promise((resolve) => setTimeout(resolve, 200 * 2 ** attempt));
        }
      }
      if (lastErr) throw lastErr;
      inputTokens += data.usage?.input_tokens || 0;
      outputTokens += data.usage?.output_tokens || 0;
      const toolUses = (data.content || []).filter((block) => block.type === 'tool_use');
      if (!toolUses.length) {
        const text = (data.content || [])
          .filter((block) => block.type === 'text')
          .map((block) => block.text)
          .join('\n');
        noteSuccess();
        return { text, inputTokens, outputTokens, toolCalls };
      }
      history.push({ role: 'assistant', content: data.content });
      const results = [];
      for (const use of toolUses) {
        if (toolCalls >= maxToolCalls) break;
        toolCalls += 1;
        const ran = await onTool(use.name, use.input || {});
        results.push({
          type: 'tool_result',
          tool_use_id: use.id,
          content: JSON.stringify({ untrusted_crm_data: ran.result || ran }),
        });
      }
      history.push({ role: 'user', content: results });
    }
    noteSuccess();
    return { text: '', inputTokens, outputTokens, toolCalls };
  } catch (err) {
    if (err.name !== 'AbortError' && err.code !== 'ABORTED') noteFailure();
    throw err;
  }
}

export async function criticPass({ modelKey, effort, draft, toolResults, signal }) {
  if (env.aiProvider === 'mock' || process.env.NODE_ENV === 'test') {
    return { ok: true, text: draft };
  }
  const model = providerModelId(modelKey);
  if (!model || !env.anthropicApiKey) return { ok: false, text: draft };
  const data = await anthropicOnce({
    model,
    effort,
    system:
      'Compare the draft with the CRM tool results. Reply with JSON {"ok":true} if every fact is supported, otherwise {"ok":false}.',
    tools: [],
    history: [
      {
        role: 'user',
        content: JSON.stringify({ draft, toolResults: { untrusted_crm_data: toolResults } }),
      },
    ],
    signal,
  });
  const text = (data.content || [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n');
  try {
    const parsed = JSON.parse(text);
    return { ok: parsed.ok === true, text: draft };
  } catch {
    return { ok: false, text: draft };
  }
}

export async function chatWithTools(args) {
  if (env.aiProvider === 'mock' || process.env.NODE_ENV === 'test') {
    return mockChat(args);
  }
  return anthropicChat(args);
}
