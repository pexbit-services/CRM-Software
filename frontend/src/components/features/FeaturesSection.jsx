import PinnedScrollStory from './PinnedScrollStory';
import LeadVault3D from './LeadVault3D';
import { FaceAvatar } from './FeatureAvatars';
import './FeaturesSection.css';

const FEATURE_COPY = [
  {
    id: 'lead-vault',
    title: 'Lead Vault',
    description:
      'Every enquiry in one searchable desk — status, owner, notes, and activity history. Table and Kanban, bulk import, and a full timeline so nothing lives only in a spreadsheet.',
  },
  {
    id: 'lead-pulse',
    title: 'Lead Pulse score',
    description:
      'Hot, warm, and cold badges from status, follow-up date, source, and age. Pulse weighs stage, overdue work, and ownership into a 0–100 score on every lead.',
  },
  {
    id: 'round-robin',
    title: 'Round-robin assignment',
    description:
      'Fair rotation across active sales employees. Switch to manual when managers want control — new and unassigned leads rotate automatically.',
  },
  {
    id: 'follow-up-radar',
    title: 'Follow-up Radar',
    description:
      'Today, pending, and missed tabs with urgency labels so overdue items surface early. Managers see counts on the Command Center signal band.',
  },
  {
    id: 'ivr-calls',
    title: 'IVR click-to-call',
    description:
      'Dial from the lead profile. Recordings and call status land on the same customer timeline — reps stay inside the CRM.',
  },
];

/** Compact brand-matched SVG marks — unique per concept, readable at small size. */
function Icon({ name }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.85,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };
  switch (name) {
    case 'flame':
      return (
        <svg {...common}>
          <path d="M12 3c2.5 3 4 5.2 4 8a4 4 0 1 1-8 0c0-1.6.7-3.2 1.6-4.5.5 1.4 1.4 2.4 2.4 2.9C11.2 7.8 11.5 5.2 12 3Z" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
        </svg>
      );
    case 'snow':
      return (
        <svg {...common}>
          <path d="M12 3v18M4.5 7.5l15 9M4.5 16.5l15-9M8 5.5l4 2.5 4-2.5M8 18.5l4-2.5 4 2.5" />
        </svg>
      );
    case 'phone':
      return (
        <svg {...common}>
          <path d="M8.5 4.5h3l1.2 3.2-1.8 1.1a11 11 0 0 0 4.3 4.3l1.1-1.8 3.2 1.2v3a1.5 1.5 0 0 1-1.6 1.5A13.5 13.5 0 0 1 5 8.1a1.5 1.5 0 0 1 1.5-1.6h2Z" />
        </svg>
      );
    case 'note':
      return (
        <svg {...common}>
          <path d="M7 4.5h7.5L19 9v10.5H7V4.5Z" />
          <path d="M14.5 4.5V9H19M9.5 12.5h5M9.5 15.5h3.5" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.25" />
          <path d="M10 8.8v6.4l5.2-3.2L10 8.8Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="4" y="6" width="16" height="14" rx="2" />
          <path d="M8 4v4M16 4v4M4 11h16" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.25" />
          <path d="M12 8v4.5l3 1.8" />
        </svg>
      );
    case 'alert':
      return (
        <svg {...common}>
          <path d="M12 4.5 20 19H4L12 4.5Z" />
          <path d="M12 10v4M12 16.5h.01" />
        </svg>
      );
    case 'signal':
      return (
        <svg {...common}>
          <path d="M4 16.5v-2M8 16.5v-5M12 16.5V8M16 16.5v-7M20 16.5v-3" />
        </svg>
      );
    case 'rotate':
      return (
        <svg {...common}>
          <path d="M4.5 12a7.5 7.5 0 0 1 12.6-5.5L19 4v6h-6" />
          <path d="M19.5 12a7.5 7.5 0 0 1-12.6 5.5L5 20v-6h6" />
        </svg>
      );
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="9" r="3.2" />
          <path d="M5.5 19c1.4-3 3.7-4.5 6.5-4.5S17.1 16 18.5 19" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.25" />
          <path d="m8.5 12.2 2.3 2.3 4.7-5" />
        </svg>
      );
    case 'board':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="7" height="14" rx="1.5" />
          <rect x="13" y="5" width="7" height="9" rx="1.5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.25" />
        </svg>
      );
  }
}

function Avatar({ initials, tone = 'purple', icon, face }) {
  if (face) return <FaceAvatar who={face} tone={tone} />;
  return (
    <span className={`pfx-ava pfx-ava--${tone}`} aria-hidden="true">
      {icon ? <Icon name={icon} /> : <em>{initials}</em>}
    </span>
  );
}

function VaultArt({ label, hint, rows = [], bullets = [], people = [], score }) {
  return (
    <div className="pfx-art" aria-hidden="true">
      <div className="pfx-art__window">
        <div className="pfx-art__bar">
          <span />
          <span />
          <span />
          <strong>{label}</strong>
        </div>
        <div className="pfx-art__body">
          <div className="pfx-art__top">
            <div className="pfx-art__headline">{hint}</div>
            {score != null ? (
              <div className="pfx-art__score" title="Pulse score">
                <svg viewBox="0 0 36 36" className="pfx-art__ring">
                  <circle className="pfx-art__ring-bg" cx="18" cy="18" r="14" />
                  <circle
                    className="pfx-art__ring-fg"
                    cx="18"
                    cy="18"
                    r="14"
                    style={{ strokeDasharray: `${score * 0.88} 88` }}
                  />
                </svg>
                <strong>{score}</strong>
              </div>
            ) : null}
          </div>

          <div className="pfx-art__blocks">
            {rows.map((row) => (
              <div
                key={row.label}
                className={`pfx-art__block${row.active ? ' pfx-art__block--accent' : ''}`}
              >
                <Avatar tone={row.tone} icon={row.icon} initials={row.initials} face={row.face} />
                <strong>{row.label}</strong>
                {row.meta ? <small>{row.meta}</small> : null}
              </div>
            ))}
          </div>

          {people.length > 0 ? (
            <ul className="pfx-art__people">
              {people.map((p) => (
                <li key={p.name}>
                  <Avatar initials={p.initials} tone={p.tone} face={p.face} />
                  <div>
                    <strong>{p.name}</strong>
                    <span>{p.meta}</span>
                  </div>
                  <em className={`pfx-art__pill pfx-art__pill--${p.tone}`}>{p.badge}</em>
                </li>
              ))}
            </ul>
          ) : null}

          {bullets.length > 0 ? (
            <ul className="pfx-art__chips">
              {bullets.map((b) => (
                <li key={b.text}>
                  <Avatar tone={b.tone || 'purple'} icon={b.icon} />
                  <span>{b.text}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const DEFAULT_PANELS = {
  'lead-vault': <LeadVault3D />,
  'lead-pulse': (
    <VaultArt
      label="Pulse"
      hint="0–100 score on every lead"
      score={86}
      rows={[
        { label: 'Hot', meta: 'Score 80+', icon: 'flame', tone: 'hot', active: true },
        { label: 'Warm', meta: 'Score 45–79', icon: 'sun', tone: 'warm' },
        { label: 'Cold', meta: 'Score under 45', icon: 'snow', tone: 'cold' },
      ]}
      people={[
        { name: 'Asha Mehta', face: 'asha', meta: 'Site visit due', badge: 'Hot', tone: 'hot' },
        {
          name: 'Karan Shah',
          face: 'karan',
          meta: 'Callback tomorrow',
          badge: 'Warm',
          tone: 'warm',
        },
        { name: 'Omar Khan', face: 'omar', meta: 'No touch 12d', badge: 'Cold', tone: 'cold' },
      ]}
      bullets={[]}
    />
  ),
  'round-robin': (
    <VaultArt
      label="Assign"
      hint="Fair rotation across the floor"
      rows={[
        { label: 'Riya', meta: 'Next up', face: 'riya', tone: 'purple', active: true },
        { label: 'Dev', meta: '2 assigned', face: 'dev', tone: 'violet' },
        { label: 'Priya', meta: '1 assigned', face: 'priya', tone: 'lilac' },
      ]}
      people={[
        {
          name: 'New enquiry · Mumbai',
          face: 'lead',
          meta: 'Auto → Riya',
          badge: 'Routed',
          tone: 'purple',
        },
        {
          name: 'Inbound · Website',
          face: 'web',
          meta: 'Auto → Dev',
          badge: 'Routed',
          tone: 'violet',
        },
        {
          name: 'Referral · Local',
          face: 'local',
          meta: 'Manual hold',
          badge: 'Manual',
          tone: 'warm',
        },
      ]}
      bullets={[]}
    />
  ),
  'follow-up-radar': (
    <VaultArt
      label="Radar"
      hint="Today · pending · overdue"
      rows={[
        { label: 'Today', meta: '8 due', icon: 'calendar', tone: 'purple', active: true },
        { label: 'Pending', meta: '14 open', icon: 'clock', tone: 'warm' },
        { label: 'Overdue', meta: '3 missed', icon: 'alert', tone: 'hot' },
      ]}
      people={[
        {
          name: 'Callback · Asha',
          face: 'asha',
          meta: 'Due 11:30',
          badge: 'Today',
          tone: 'purple',
        },
        {
          name: 'Quote follow-up',
          face: 'neha',
          meta: 'Due tomorrow',
          badge: 'Pending',
          tone: 'warm',
        },
        { name: 'Missed · Omar', face: 'omar', meta: '2 days late', badge: 'Overdue', tone: 'hot' },
      ]}
      bullets={[]}
    />
  ),
  'ivr-calls': (
    <VaultArt
      label="IVR"
      hint="Call + recording on the lead"
      rows={[
        { label: 'Dial', meta: 'One click', icon: 'phone', tone: 'purple', active: true },
        { label: 'Log', meta: 'Auto status', icon: 'note', tone: 'violet' },
        { label: 'Replay', meta: 'Coaching', icon: 'play', tone: 'lilac' },
      ]}
      people={[
        {
          name: 'Asha Mehta',
          face: 'asha',
          meta: 'Answered · 4m 12s',
          badge: 'Live',
          tone: 'purple',
        },
        { name: 'Karan Shah', face: 'karan', meta: 'Missed · retry', badge: 'Missed', tone: 'hot' },
        {
          name: 'Neha Iyer',
          face: 'neha',
          meta: 'Recording ready',
          badge: 'Replay',
          tone: 'lilac',
        },
      ]}
      bullets={[]}
    />
  ),
};

/**
 * Main /features story — pinned scroll on desktop, stacked on mobile.
 * Pass `panels` to replace mockups with real CRM screenshots later.
 */
export default function FeaturesSection({ panels = {} }) {
  const merged = { ...DEFAULT_PANELS, ...panels };
  const items = FEATURE_COPY.map((item) => ({
    ...item,
    panel: merged[item.id] ?? (
      <VaultArt
        label={item.title}
        hint={item.description}
        bullets={[{ text: item.description, icon: 'check' }]}
      />
    ),
  }));

  return (
    <section className="pfx-features" aria-label="Product features">
      <div className="pfx-features__intro">
        <h2 className="pfx-features__heading">Built for the sales floor</h2>
        <p className="pfx-features__lede">
          Five core workflows that keep leads owned, calls logged, and follow-ups on time.
        </p>
      </div>
      <PinnedScrollStory items={items} />
    </section>
  );
}

export { FEATURE_COPY };
