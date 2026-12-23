/** Shapes real dashboard rows for the Sankey, time series and stacked area graphs. */

export const CHART_TYPES = [
  { id: 'sankey', label: 'Sankey' },
  { id: 'series', label: 'Time series' },
  { id: 'area', label: 'Stacked area' },
];

export const CHART_COLORS = [
  '#3b82f6',
  '#22c55e',
  '#f59e0b',
  '#ef4444',
  '#a855f7',
  '#14b8a6',
  '#64748b',
];

const GROUP_LIMIT = 6;
export const OTHER_LABEL = 'Other';

/** Biggest groups keep their name; the tail is folded into "Other". */
function topNames(rows, nameOf) {
  const totals = new Map();
  for (const row of rows) {
    const name = nameOf(row);
    totals.set(name, (totals.get(name) || 0) + (row.count ?? 1));
  }
  const names = [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  const kept = new Set(names.slice(0, GROUP_LIMIT));
  return {
    names: names.length > GROUP_LIMIT ? [...names.slice(0, GROUP_LIMIT), OTHER_LABEL] : names,
    pick: (row) => (kept.has(nameOf(row)) ? nameOf(row) : OTHER_LABEL),
  };
}

export function buildSankey(rows = [], fromOf, toOf) {
  const live = rows.filter((row) => (row.count ?? 1) > 0);
  const from = topNames(live, fromOf);
  const to = topNames(live, toOf);
  const nodes = [
    ...from.names.map((name) => ({ name, side: 'from' })),
    ...to.names.map((name) => ({ name, side: 'to' })),
  ];
  const links = new Map();
  for (const row of live) {
    const source = from.names.indexOf(from.pick(row));
    const target = from.names.length + to.names.indexOf(to.pick(row));
    const key = `${source}-${target}`;
    const link = links.get(key) || { source, target, value: 0, colorIndex: source };
    link.value += row.count ?? 1;
    links.set(key, link);
  }
  return { nodes, links: [...links.values()] };
}

/** One point per day with a count for every group. */
export function buildSeries(rows = [], days = [], groupOf) {
  const group = topNames(rows, groupOf);
  const points = days.map((day) => {
    const point = { label: day.label };
    for (const name of group.names) point[name] = 0;
    return point;
  });
  let total = 0;
  for (const row of rows) {
    const point = points[row.day];
    if (!point) continue;
    point[group.pick(row)] += 1;
    total += 1;
  }
  return { keys: group.names, points, total };
}
