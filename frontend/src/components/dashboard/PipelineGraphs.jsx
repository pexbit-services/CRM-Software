/** Point on the half-circle gauge for a score from 0 to 100. */
function markerAt(score) {
  const angle = Math.PI * (1 - Math.max(0, Math.min(100, score)) / 100);
  return { cx: 60 + 50 * Math.cos(angle), cy: 60 - 50 * Math.sin(angle) };
}

const ZONES = [
  { from: 0, size: 50, color: '#ef4444', label: 'Critical 0–49' },
  { from: 50, size: 25, color: '#f59e0b', label: 'Watch 50–74' },
  { from: 75, size: 25, color: '#22c55e', label: 'Stable 75+' },
];

export function HealthGauge({ score, label }) {
  return (
    <figure className="health-gauge">
      <svg viewBox="0 0 120 70" role="img" aria-label={`Health ${score} out of 100, ${label}`}>
        {ZONES.map((zone) => (
          <path
            key={zone.label}
            d="M 10 60 A 50 50 0 0 1 110 60"
            fill="none"
            stroke={zone.color}
            strokeWidth="9"
            pathLength="100"
            strokeDasharray={`${zone.size} 200`}
            strokeDashoffset={-zone.from}
          />
        ))}
        <circle {...markerAt(score)} r="6" className="health-gauge__marker" />
        <text x="60" y="52" textAnchor="middle" className="health-gauge__score">
          {score}
        </text>
        <text x="60" y="66" textAnchor="middle" className="health-gauge__label">
          {label}
        </text>
      </svg>
      <figcaption>
        {ZONES.map((zone) => (
          <span key={zone.label}>
            <i style={{ background: zone.color }} />
            {zone.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/** Horizontal bars with the number written beside each one. */
export function MetricBars({ rows, max, unit = '' }) {
  const top = max || Math.max(...rows.map((row) => Math.abs(row.value)), 1);
  return (
    <ul className="pipe-bars">
      {rows.map((row) => (
        <li key={row.id || row.label}>
          <span className="pipe-bars__label">{row.label}</span>
          <strong>
            {row.text ?? row.value}
            {unit}
          </strong>
          <span className="pipe-bars__track" aria-hidden="true">
            <i
              style={{
                width: `${Math.min(100, (Math.abs(row.value) / top) * 100)}%`,
                background: row.color,
              }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}
