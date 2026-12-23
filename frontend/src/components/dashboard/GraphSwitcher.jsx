import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Sankey,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { buildSankey, buildSeries, CHART_COLORS, CHART_TYPES } from '../../utils/chartData';

const HEIGHT = 260;

function readType(key) {
  try {
    const saved = localStorage.getItem(key);
    return CHART_TYPES.some((type) => type.id === saved) ? saved : 'sankey';
  } catch {
    return 'sankey';
  }
}

function short(name) {
  const text = String(name || '');
  return text.length > 14 ? `${text.slice(0, 13)}…` : text;
}

/** Labels sit inside the flow so they never clip on narrow screens. */
function SankeyNode({ x, y, width, height, index, payload }) {
  const left = payload.side === 'from';
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={Math.max(height, 2)}
        rx={2}
        fill={CHART_COLORS[index % CHART_COLORS.length]}
      />
      <text
        x={left ? x + width + 6 : x - 6}
        y={y + height / 2}
        textAnchor={left ? 'start' : 'end'}
        dominantBaseline="middle"
        className="graph-switch__node-label"
      >
        {short(payload.name)} ({payload.value})
      </text>
    </g>
  );
}

/** Each flow takes the colour of where it starts, so paths can be told apart. */
function SankeyLink({
  sourceX,
  sourceY,
  sourceControlX,
  targetX,
  targetY,
  targetControlX,
  linkWidth,
  payload,
}) {
  const color = CHART_COLORS[payload.colorIndex % CHART_COLORS.length];
  return (
    <path
      d={`M${sourceX},${sourceY}C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
      fill="none"
      stroke={color}
      strokeOpacity={0.35}
      strokeWidth={Math.max(linkWidth, 1)}
    />
  );
}

/**
 * One graph with a Sankey / Time series / Stacked area choice, remembered per widget.
 * Sankey uses all matching customers; the two time views use new customers per day.
 */
export default function GraphSwitcher({
  storageKey,
  title,
  flow = [],
  daily = [],
  days = [],
  fromOf,
  toOf,
  seriesOf,
  sankeyNote,
  seriesNote,
}) {
  const [type, setType] = useState(() => readType(storageKey));
  const sankey = useMemo(() => buildSankey(flow, fromOf, toOf), [flow, fromOf, toOf]);
  const series = useMemo(() => buildSeries(daily, days, seriesOf), [daily, days, seriesOf]);

  const choose = (next) => {
    setType(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      /* the choice still applies until the page is reloaded */
    }
  };

  const empty = type === 'sankey' ? sankey.links.length === 0 : series.total === 0;
  const Chart = type === 'area' ? AreaChart : LineChart;

  return (
    <div className="graph-switch">
      <div className="graph-switch__tabs" role="group" aria-label={`${title} graph type`}>
        {CHART_TYPES.map((option) => (
          <button
            key={option.id}
            type="button"
            className="graph-switch__tab"
            aria-pressed={type === option.id}
            onClick={() => choose(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="graph-switch__note">{type === 'sankey' ? sankeyNote : seriesNote}</p>
      {empty ? (
        <p className="graph-switch__empty">
          {type === 'sankey' ? 'No customers to chart yet.' : 'No new customers in this period.'}
        </p>
      ) : (
        <div className="graph-switch__canvas">
          <ResponsiveContainer width="100%" height={HEIGHT}>
            {type === 'sankey' ? (
              <Sankey
                data={sankey}
                node={SankeyNode}
                nodeWidth={10}
                nodePadding={18}
                link={SankeyLink}
                margin={{ top: 8, right: 2, bottom: 8, left: 2 }}
              >
                <Tooltip />
              </Sankey>
            ) : (
              <Chart data={series.points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--muted)', fontSize: 11 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  allowDecimals={false}
                  width={28}
                  tick={{ fill: 'var(--muted)', fontSize: 11 }}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {series.keys.map((key, i) => {
                  const color = CHART_COLORS[i % CHART_COLORS.length];
                  return type === 'area' ? (
                    <Area
                      key={key}
                      type="monotone"
                      dataKey={key}
                      stackId="total"
                      stroke={color}
                      fill={color}
                      fillOpacity={0.55}
                    />
                  ) : (
                    <Line
                      key={key}
                      type="monotone"
                      dataKey={key}
                      stroke={color}
                      strokeWidth={2}
                      dot={{ r: 2 }}
                    />
                  );
                })}
              </Chart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
