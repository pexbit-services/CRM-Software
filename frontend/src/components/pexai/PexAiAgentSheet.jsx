import { useEffect, useRef, useState } from 'react';
import { aiApi, leadsApi } from '../../api';
import { resolveApiUrl } from '../../api/client';
import { AI_ASSISTANT_NAME } from '../../constants/modularPricing';
import { useAuth } from '../../context/AuthContext';
import { useLayout } from '../../context/LayoutContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../ConfirmDialog';
import { detectPexLanguage, pexDisclaimer } from '../../utils/pexAiCopy';

function setInert(el, on) {
  if (!el) return;
  if (on) el.setAttribute('inert', '');
  else el.removeAttribute('inert');
}

export default function PexAiAgentSheet() {
  const { user } = useAuth();
  const toast = useToast();
  const { pexAiOpen, closePexAi, pexAiSeed } = useLayout();
  const entitled = user?.aiEntitled === true;
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState([]);
  const [steps, setSteps] = useState([]);
  const [showSteps, setShowSteps] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [recent, setRecent] = useState([]);
  const [catalog, setCatalog] = useState({ models: [], efforts: [] });
  const [modelKey, setModelKey] = useState('standard');
  const [effortKey, setEffortKey] = useState('medium');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [lastMessageId, setLastMessageId] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [answer, setAnswer] = useState('');
  const abortRef = useRef(null);
  const dockRef = useRef(null);
  const startedAt = useRef(0);
  const sentSeed = useRef('');
  const language = detectPexLanguage(
    input || messages.filter((m) => m.role === 'user').at(-1)?.content
  );

  useEffect(() => {
    setInert(dockRef.current, !pexAiOpen);
  }, [pexAiOpen]);

  useEffect(() => {
    if (!pexAiOpen || !entitled) return undefined;
    aiApi
      .pexCatalog()
      .then((res) => {
        const data = res.data?.data || {};
        setCatalog({ models: data.models || [], efforts: data.efforts || [] });
        if (data.preference?.modelKey) setModelKey(data.preference.modelKey);
        if (data.preference?.effortKey) setEffortKey(data.preference.effortKey);
      })
      .catch(() => {});
    aiApi
      .pexConversations()
      .then((res) => setRecent(res.data?.data || []))
      .catch(() => setRecent([]));
    return undefined;
  }, [pexAiOpen, entitled]);

  const persistChoice = async (nextModel, nextEffort) => {
    setModelKey(nextModel);
    setEffortKey(nextEffort);
    try {
      await aiApi.savePexPreference({ modelKey: nextModel, effortKey: nextEffort });
    } catch {
      /* preference save failure should not block the next question */
    }
  };

  const send = async (preset) => {
    const question = String(preset ?? input).trim();
    if (!question || busy || !entitled) return;
    setInput('');
    setError('');
    setBusy(true);
    setShowSteps(false);
    setStopped(false);
    setSteps([]);
    setProposal(null);
    setAnswer('');
    startedAt.current = Date.now();
    try {
      localStorage.setItem('pex-ai-language', detectPexLanguage(question));
    } catch {
      /* ignore */
    }
    setMessages((prev) => [...prev, { role: 'user', content: question }]);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${resolveApiUrl()}/ai/pex/chat`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          question,
          model: modelKey,
          effort: effortKey,
          conversationId,
        }),
      });
      if (!res.ok || !res.body) {
        const payload = await res.json().catch(() => ({}));
        setError(payload.message || 'Pex AI is busy right now. Please try again in a moment.');
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let streamed = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';
        for (const chunk of chunks) {
          const line = chunk.replace(/^data: /, '').trim();
          if (!line) continue;
          const event = JSON.parse(line);
          if (event.type === 'step') {
            setSteps((prev) => {
              const next = prev.filter((step) => step.id !== event.id);
              const existing = prev.find((step) => step.id === event.id);
              next.push({
                id: event.id,
                text: event.text || existing?.text || '',
                status: event.status,
              });
              return next;
            });
          }
          if (event.type === 'token') {
            streamed += event.text || '';
            setAnswer(streamed);
          }
          if (event.type === 'proposal') setProposal(event);
          if (event.type === 'error') {
            if (event.message === 'Stopped') setStopped(true);
            else setError(event.message);
          }
          if (event.type === 'done') {
            setConversationId(event.conversationId || null);
            setLastMessageId(event.messageId || null);
          }
        }
      }
      if (streamed) setMessages((prev) => [...prev, { role: 'assistant', content: streamed }]);
    } catch (err) {
      if (err.name === 'AbortError') setStopped(true);
      else setError('Pex AI is busy right now. Please try again in a moment.');
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  useEffect(() => {
    if (!pexAiOpen || !entitled || !pexAiSeed || sentSeed.current === pexAiSeed) return;
    sentSeed.current = pexAiSeed;
    send(pexAiSeed);
    // send is recreated each render; seed identity is the trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pexAiOpen, entitled, pexAiSeed]);

  const confirmProposal = async () => {
    if (!proposal?.leadId && !proposal?.id) return;
    try {
      const payload = proposal;
      await leadsApi.addFollowUp(payload.leadId, {
        scheduledAt: payload.scheduledAt,
        remarks: payload.remarks,
      });
      await aiApi.confirmPexAction(payload.id);
      toast.success('Follow-up scheduled');
      setProposal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not schedule follow-up');
    }
  };

  const startMic = () => {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) return;
    const rec = new Speech();
    rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    rec.onresult = (event) => {
      const said = event.results?.[0]?.[0]?.transcript || '';
      if (said) setInput(said);
    };
    rec.start();
  };

  if (!entitled) return null;

  const modelLabel = catalog.models.find((m) => m.key === modelKey)?.displayName || 'Pex AI';
  const effortLabel = catalog.efforts.find((e) => e.key === effortKey)?.label || 'Medium';
  const speechOk =
    typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  return (
    <aside
      ref={dockRef}
      className={`pex-ai-dock${pexAiOpen ? ' is-open' : ''}`}
      aria-hidden={pexAiOpen ? undefined : true}
      aria-label={AI_ASSISTANT_NAME}
    >
      <header className="pex-ai-dock__head">
        <h2 className="pex-ai-dock__title">{AI_ASSISTANT_NAME}</h2>
        <button
          type="button"
          className="pex-ai-dock__close"
          onClick={() => {
            setMessages([]);
            setConversationId(null);
            setProposal(null);
            setSteps([]);
          }}
        >
          New chat
        </button>
        <button
          type="button"
          className="pex-ai-dock__close"
          onClick={closePexAi}
          aria-label="Close"
        >
          ×
        </button>
      </header>
      {recent.length ? (
        <ul className="pex-ai-recent">
          {recent.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                onClick={async () => {
                  const res = await aiApi.pexConversation(row.id);
                  setConversationId(row.id);
                  setMessages(res.data?.data?.messages || []);
                }}
              >
                {row.title || 'Chat'}
              </button>
              <button type="button" onClick={() => setDeleteId(row.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="pex-ai-dock__msgs" aria-live="polite">
        {messages.map((m, i) => (
          <div
            key={`${m.role}-${i}`}
            className={`pex-ai-dock__bubble pex-ai-dock__bubble--${m.role}`}
          >
            {m.content}
            {m.role === 'assistant' && /draft/i.test(m.content) ? (
              <button type="button" onClick={() => navigator.clipboard?.writeText(m.content)}>
                Copy
              </button>
            ) : null}
          </div>
        ))}
        {busy && answer ? (
          <div className="pex-ai-dock__bubble pex-ai-dock__bubble--assistant">{answer}</div>
        ) : null}
        {busy ? (
          <div className="pex-ai-steps" aria-live="polite">
            <p>Pex AI is working…</p>
            <ul>
              {steps.map((step) => (
                <li key={step.id}>
                  {step.status === 'done' ? '✓' : '…'} {step.text}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {stopped ? <p>Stopped</p> : null}
        {!busy && steps.length > 0 ? (
          <button
            type="button"
            className="pex-ai-steps-link"
            onClick={() => setShowSteps((v) => !v)}
          >
            Show steps
          </button>
        ) : null}
        {showSteps ? (
          <ul className="pex-ai-steps">
            {steps.map((step) => (
              <li key={step.id}>{step.text}</li>
            ))}
            <li>{Math.max(1, Math.round((Date.now() - startedAt.current) / 1000))}s</li>
          </ul>
        ) : null}
        {proposal ? (
          <div className="pex-ai-proposal">
            <p>
              Create a follow-up for {proposal.customerName} at {proposal.scheduledAt}
            </p>
            <button type="button" className="btn-primary" onClick={confirmProposal}>
              Confirm
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={async () => {
                await aiApi.rejectPexAction(proposal.id);
                setProposal(null);
              }}
            >
              Cancel
            </button>
          </div>
        ) : null}
        {lastMessageId ? (
          <div className="pex-ai-feedback">
            <button
              type="button"
              onClick={() => aiApi.pexFeedback({ messageId: lastMessageId, vote: 'up' })}
            >
              Helpful
            </button>
            <button
              type="button"
              onClick={() => aiApi.pexFeedback({ messageId: lastMessageId, vote: 'down' })}
            >
              Not helpful
            </button>
          </div>
        ) : null}
      </div>
      {error ? <p className="pex-ai-dock__err">{error}</p> : null}
      <form
        className="pex-ai-dock__form"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          className="input pex-ai-dock__input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Pex AI…"
          autoComplete="off"
          disabled={busy || !pexAiOpen}
        />
        {speechOk ? (
          <button type="button" onClick={startMic} aria-label="Speak">
            Mic
          </button>
        ) : null}
        {busy ? (
          <button type="button" className="btn-primary" onClick={() => abortRef.current?.abort()}>
            Stop
          </button>
        ) : (
          <button type="submit" className="btn-primary" disabled={!input.trim()}>
            Send
          </button>
        )}
        <button
          type="button"
          className="pex-ai-picker"
          aria-haspopup="dialog"
          aria-expanded={pickerOpen}
          onClick={() => setPickerOpen((v) => !v)}
        >
          {modelLabel} · {effortLabel}
        </button>
      </form>
      {pickerOpen ? (
        <div className="pex-ai-picker-panel" role="dialog" aria-label="Model and effort">
          {catalog.models.map((model) => (
            <button
              key={model.key}
              type="button"
              disabled={model.disabled}
              aria-pressed={model.key === modelKey}
              onClick={() => persistChoice(model.key, effortKey)}
            >
              {model.key === modelKey ? '✓ ' : ''}
              {model.displayName}
              <span>{model.disabled ? model.disabledReason : model.description}</span>
            </button>
          ))}
          <p>
            Higher effort means more thorough answers, but takes longer and uses your monthly limit
            faster.
          </p>
          {catalog.efforts.map((effort) => (
            <button
              key={effort.key}
              type="button"
              disabled={effort.disabled}
              onClick={() => persistChoice(modelKey, effort.key)}
            >
              {effort.label}
              {effort.recommended ? ' Recommended' : ''}
              {effort.disabled ? ` ${effort.disabledReason}` : ''}
              {effort.usageHint ? ` ${effort.usageHint}` : ''}
            </button>
          ))}
        </div>
      ) : null}
      <p className="pex-ai-disclaimer">{pexDisclaimer(language)}</p>
      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete this chat?"
        body="This removes the conversation from your recent chats."
        confirmLabel="Delete"
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          await aiApi.deletePexConversation(deleteId);
          setRecent((rows) => rows.filter((row) => row.id !== deleteId));
          setDeleteId(null);
        }}
      />
    </aside>
  );
}
