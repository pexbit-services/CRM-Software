import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildLeadHeat, idleLabel } from '../../utils/leadHeat';

const LEVELS = [
  ['fresh', 'Fresh (today)'],
  ['cooling', 'Cooling (1–3 days)'],
  ['cold', 'Cold (3+ days)'],
];

/** One tile per open customer; the brightest tiles have waited the longest. */
export default function LeadHeatMap({ leads = [], statusLabels = {}, withRange }) {
  const { total, counts, tiles } = useMemo(() => buildLeadHeat(leads), [leads]);
  const [pickedId, setPickedId] = useState(null);
  if (!total) return null;
  const picked = tiles.find((item) => item.lead.id === pickedId) || tiles[0];

  return (
    <div className="lead-heat">
      <div className="lead-heat__head">
        <p className="lead-heat__title">Customer heat map</p>
        <p className="lead-heat__meta">
          {tiles.length < total ? `${tiles.length} of ${total} open` : `${total} open`}
        </p>
      </div>
      <div className="lead-heat__grid">
        {tiles.map(({ lead, idleMs, level }) => (
          <button
            key={lead.id}
            type="button"
            className={`lead-heat__tile lead-heat__tile--${level}`}
            aria-pressed={picked.lead.id === lead.id}
            aria-label={`${lead.customerName}, untouched ${idleLabel(idleMs)}`}
            title={`${lead.customerName} · ${idleLabel(idleMs)}`}
            onClick={() => setPickedId(lead.id)}
          />
        ))}
      </div>
      <ul className="lead-heat__legend">
        {LEVELS.map(([level, label]) => (
          <li key={level}>
            <span className={`lead-heat__swatch lead-heat__tile--${level}`} aria-hidden="true" />
            {label} <strong>{counts[level]}</strong>
          </li>
        ))}
      </ul>
      <div className="lead-heat__picked">
        <div>
          <p>{picked.lead.customerName}</p>
          <span>
            {statusLabels[picked.lead.status] || picked.lead.status} · untouched{' '}
            {idleLabel(picked.idleMs)}
          </span>
        </div>
        <Link to={withRange(`/leads/${picked.lead.id}`)} className="btn-primary no-underline">
          Open
        </Link>
      </div>
    </div>
  );
}
