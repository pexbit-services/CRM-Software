import { useEffect, useState } from 'react';
import { aiApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLayout } from '../../context/LayoutContext';
import Avatar from '../Avatar';
import LockedFeature from './LockedFeature';
import { detectPexLanguage, pexDisclaimer } from '../../utils/pexAiCopy';

const CHIPS = {
  en: ['Who should I call today?', 'Show overdue follow-ups', 'How is my team doing this week?'],
  hinglish: [
    'Aaj kisko call karun?',
    'Overdue follow-ups dikhao',
    'Is hafte team kaisi chal rahi hai?',
  ],
  hi: ['आज किसे कॉल करूँ?', 'बाकी फॉलो-अप दिखाओ', 'इस हफ्ते टीम कैसी चल रही है?'],
};

function lastLanguage() {
  try {
    return localStorage.getItem('pex-ai-language') || 'en';
  } catch {
    return 'en';
  }
}

export default function PexAiDashboardCard() {
  const { user } = useAuth();
  const { openPexAi } = useLayout();
  const entitled = user?.aiEntitled === true;
  const [question, setQuestion] = useState('');
  const [priorities, setPriorities] = useState([]);
  const language = question ? detectPexLanguage(question) : lastLanguage();
  const firstName = String(user?.name || '').split(' ')[0] || 'there';

  useEffect(() => {
    if (!entitled) return undefined;
    let alive = true;
    aiApi
      .pexPriorities()
      .then((res) => {
        if (alive) setPriorities(res.data?.data || []);
      })
      .catch(() => {
        if (alive) setPriorities([]);
      });
    return () => {
      alive = false;
    };
  }, [entitled]);

  if (!entitled) {
    return (
      <section className="dash-v2__card pex-ai-card pex-ai-card--locked" aria-label="Pex AI locked">
        <div className="pex-ai-card__lock-copy">
          <strong>Pex AI</strong>
          <span>Locked</span>
          <p>Get answers about your customers in Hindi, English and Hinglish.</p>
        </div>
        <LockedFeature className="btn-primary">Unlock Pex AI</LockedFeature>
      </section>
    );
  }

  const ask = (text) => {
    const q = String(text || question).trim();
    if (!q) return;
    try {
      localStorage.setItem('pex-ai-language', detectPexLanguage(q));
    } catch {
      /* ignore */
    }
    openPexAi(q);
    setQuestion('');
  };

  return (
    <section className="dash-v2__card pex-ai-card" aria-label="Pex AI">
      <div className="pex-ai-card__row">
        <div>
          <h2>Pex AI</h2>
          <p>Hello {firstName}, ask about your customers, follow-ups or team.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => openPexAi()}>
          Open chat
        </button>
      </div>
      <form
        className="pex-ai-card__ask"
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything about your customers, follow-ups or team"
          aria-label="Ask Pex AI"
        />
        <button type="submit" className="btn-primary">
          Send
        </button>
      </form>
      <p className="pex-ai-disclaimer">{pexDisclaimer(language)}</p>
      <div className="pex-ai-card__chips">
        {(CHIPS[language] || CHIPS.en).map((chip) => (
          <button key={chip} type="button" className="pex-ai-dock__chip" onClick={() => ask(chip)}>
            {chip}
          </button>
        ))}
      </div>
      <div className="pex-ai-card__priorities">
        <p>Today&apos;s top 3 priorities</p>
        {priorities.length === 0 ? (
          <p className="text-sm text-muted">Nothing urgent right now.</p>
        ) : (
          <ul>
            {priorities.map((item) => (
              <li key={`${item.customerId}-${item.reason}`}>
                <Avatar name={item.name} size="sm" />
                <span>
                  {item.name} · {item.reason}
                </span>
                {item.customerId ? (
                  <a className="btn-primary" href={`/leads/${item.customerId}`}>
                    Call
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
