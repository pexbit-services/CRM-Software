import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Mic01Icon } from '@hugeicons/core-free-icons';
import { aiApi, leadsApi } from '../../api';
import { resolveApiUrl } from '../../api/client';
import { AI_ASSISTANT_NAME } from '../../constants/modularPricing';
import { useAuth } from '../../context/AuthContext';
import { useLayout } from '../../context/LayoutContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../ConfirmDialog';
import { detectPexLanguage, pexDisclaimer } from '../../utils/pexAiCopy';
import { usePexVoice } from '../../hooks/usePexVoice';

const GENERIC_ERROR =
  'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).';
const FALLBACK_MODELS = [
  { key: 'lite', displayName: 'Pex AI Lite', description: 'Fastest. Best for quick questions.' },
  { key: 'standard', displayName: 'Pex AI', description: 'Balanced. Best for everyday work.' },
  { key: 'pro', displayName: 'Pex AI Pro', description: 'Most capable. Best for deep analysis.' },
];
const FALLBACK_EFFORTS = [
  { key: 'low', label: 'Low' },
  { key: 'medium', label: 'Medium', recommended: true },
  { key: 'high', label: 'High' },
  { key: 'extra', label: 'Extra' },
  { key: 'max', label: 'Max', usageHint: 'Uses more of your limit' },
];

function canHoverMenus() {
  return (
    typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );
}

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
  const [submenu, setSubmenu] = useState('');
  const [lastMessageId, setLastMessageId] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [answer, setAnswer] = useState('');
  const abortRef = useRef(null);
  const dockRef = useRef(null);
  const pickerRef = useRef(null);
  const startedAt = useRef(0);
  const sentSeed = useRef('');
  const language = detectPexLanguage(
    input || messages.filter((m) => m.role === 'user').at(-1)?.content
  );

  const speakNext = useRef(false);
  const sendRef = useRef(null);
  const voice = usePexVoice({
    language,
    onTranscript: setInput,
    onHeard: (said) => {
      speakNext.current = true;
      sendRef.current?.(said);
    },
    onBlocked: () => toast.error('Allow microphone access to use voice.'),
  });
  const { stopListening, stopSpeaking } = voice;

  useEffect(() => {
    setInert(dockRef.current, !pexAiOpen);
    if (!pexAiOpen) {
      speakNext.current = false;
      stopListening();
      stopSpeaking();
    }
  }, [pexAiOpen, stopListening, stopSpeaking]);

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
    const readAloud = speakNext.current;
    speakNext.current = false;
    voice.stopSpeaking();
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
        setError(payload.message || GENERIC_ERROR);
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
      if (streamed && readAloud && !controller.signal.aborted) voice.speak(streamed);
    } catch (err) {
      if (err.name === 'AbortError') setStopped(true);
      else setError(GENERIC_ERROR);
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  sendRef.current = send;

  useEffect(() => {
    if (!pickerOpen) return undefined;
    const onPointer = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setPickerOpen(false);
        setSubmenu('');
      }
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        if (submenu) setSubmenu('');
        else setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [pickerOpen, submenu]);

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

  if (!entitled) return null;

  const models = catalog.models.length ? catalog.models : FALLBACK_MODELS;
  const efforts = catalog.efforts.length ? catalog.efforts : FALLBACK_EFFORTS;
  const selectedModel =
    models.find((m) => m.key === modelKey) || models.find((m) => m.key === 'standard') || models[0];
  const modelLabel = selectedModel?.displayName || 'Pex AI';
  const effortLabel = efforts.find((e) => e.key === effortKey)?.label || 'Medium';

  const closePicker = () => {
    setPickerOpen(false);
    setSubmenu('');
  };

  const choose = async (nextModel, nextEffort) => {
    const model = models.find((item) => item.key === nextModel);
    const effort = efforts.find((item) => item.key === nextEffort);
    if (model?.disabled || effort?.disabled) return;
    closePicker();
    await persistChoice(nextModel, nextEffort);
  };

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
          className="pex-ai-dock__new"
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
      {voice.listening || voice.speaking ? (
        <div className="pex-ai-voice" role="status">
          <span className="live-feed__dot" aria-hidden="true" />
          <span>{voice.listening ? 'Listening… speak now' : 'Speaking the answer'}</span>
          <button type="button" onClick={voice.listening ? stopListening : stopSpeaking}>
            {voice.listening ? 'Cancel' : 'Stop voice'}
          </button>
        </div>
      ) : null}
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
        {voice.supported ? (
          <button
            type="button"
            className={`pex-ai-dock__mic${voice.listening ? ' is-listening' : ''}`}
            onClick={voice.listening ? stopListening : voice.startListening}
            disabled={busy || !pexAiOpen}
            aria-pressed={voice.listening}
            aria-label="Voice input"
            title="Speak your question"
          >
            <HugeiconsIcon icon={Mic01Icon} size={18} strokeWidth={1.8} />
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
      </form>
      <div className="pex-ai-dock__foot" ref={pickerRef}>
        <p className="pex-ai-disclaimer">{pexDisclaimer(language)}</p>
        <button
          type="button"
          className="pex-ai-picker"
          aria-haspopup="menu"
          aria-expanded={pickerOpen}
          onClick={() => {
            setPickerOpen((v) => !v);
            setSubmenu('');
          }}
        >
          <span>{modelLabel}</span>
          <span className="pex-ai-picker__effort">{effortLabel}</span>
        </button>
        {pickerOpen ? (
          <div
            className="pex-ai-menu"
            role="menu"
            aria-label="Model and effort"
            onKeyDown={(event) => {
              const items = [
                ...event.currentTarget.querySelectorAll('[role="menuitem"]:not(:disabled)'),
              ];
              const index = items.indexOf(document.activeElement);
              if (event.key === 'Escape') {
                event.preventDefault();
                if (submenu) setSubmenu('');
                else closePicker();
              } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                items[(index + 1) % items.length]?.focus();
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                items[(index - 1 + items.length) % items.length]?.focus();
              } else if (
                event.key === 'ArrowRight' &&
                document.activeElement?.getAttribute('aria-haspopup') === 'menu'
              ) {
                event.preventDefault();
                const label = document.activeElement.textContent || '';
                setSubmenu(label.includes('Effort') ? 'effort' : 'models');
              } else if (event.key === 'ArrowLeft' && submenu) {
                event.preventDefault();
                setSubmenu('');
              } else if (
                event.key === 'Enter' &&
                document.activeElement?.getAttribute('role') === 'menuitem'
              ) {
                event.preventDefault();
                document.activeElement.click();
              }
            }}
          >
            <div className="pex-ai-menu__current" role="menuitem">
              <span className="pex-ai-menu__check" aria-hidden="true">
                ✓
              </span>
              <span>
                <strong>{selectedModel?.displayName || 'Pex AI'}</strong>
                <span className="pex-ai-menu__desc">{selectedModel?.description || ''}</span>
              </span>
            </div>
            <button
              type="button"
              className="pex-ai-menu__row"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={submenu === 'effort'}
              onMouseEnter={() => {
                if (canHoverMenus()) setSubmenu('effort');
              }}
              onClick={() =>
                setSubmenu((v) => (canHoverMenus() ? 'effort' : v === 'effort' ? '' : 'effort'))
              }
            >
              <span>Effort</span>
              <span className="pex-ai-menu__meta">
                {effortLabel}
                <span aria-hidden="true">›</span>
              </span>
            </button>
            {submenu === 'effort' ? (
              <div className="pex-ai-submenu" role="menu" aria-label="Effort">
                <p className="pex-ai-submenu__hint">
                  Higher effort means more thorough answers, but takes longer and uses your monthly
                  limit faster.
                </p>
                {efforts.map((effort) => (
                  <button
                    key={effort.key}
                    type="button"
                    role="menuitem"
                    className="pex-ai-menu__row"
                    disabled={effort.disabled}
                    onClick={() => choose(modelKey, effort.key)}
                  >
                    <span>
                      {effort.key === effortKey ? '✓ ' : ''}
                      {effort.label}
                    </span>
                    <span className="pex-ai-menu__chips">
                      {effort.recommended ? <span className="pex-ai-chip">Recommended</span> : null}
                      {effort.key === 'max' ? (
                        <span className="pex-ai-chip pex-ai-chip--warn">
                          {effort.usageHint || 'Uses more of your limit'}
                        </span>
                      ) : null}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              className="pex-ai-menu__row"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={submenu === 'models'}
              onMouseEnter={() => {
                if (canHoverMenus()) setSubmenu('models');
              }}
              onClick={() =>
                setSubmenu((v) => (canHoverMenus() ? 'models' : v === 'models' ? '' : 'models'))
              }
            >
              <span>More models</span>
              <span aria-hidden="true">›</span>
            </button>
            {submenu === 'models' ? (
              <div className="pex-ai-submenu" role="menu" aria-label="More models">
                {models.map((model) => (
                  <button
                    key={model.key}
                    type="button"
                    role="menuitem"
                    className="pex-ai-menu__row"
                    disabled={model.disabled}
                    onClick={() => choose(model.key, effortKey)}
                  >
                    <span>
                      {model.key === modelKey ? '✓ ' : ''}
                      {model.displayName}
                    </span>
                    {model.disabled && model.disabledReason === 'Admins only' ? (
                      <span className="pex-ai-chip">Admins only</span>
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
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
