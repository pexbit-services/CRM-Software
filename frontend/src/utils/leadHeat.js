/** Groups open customers by how long their record has been untouched. */

const CLOSED = ['CONVERTED', 'NOT_INTERESTED', 'LOST'];
const DAY_MS = 24 * 60 * 60 * 1000;
export const HEAT_TILE_LIMIT = 60;

export function heatLevel(idleMs) {
  if (idleMs < DAY_MS) return 'fresh';
  if (idleMs < 3 * DAY_MS) return 'cooling';
  return 'cold';
}

export function idleLabel(idleMs) {
  const hours = Math.floor(idleMs / (60 * 60 * 1000));
  if (hours < 1) return 'under 1h';
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

/** Longest-untouched first. Counts cover every open customer, tiles are capped. */
export function buildLeadHeat(leads = [], now = Date.now()) {
  const open = leads
    .filter((lead) => lead && !CLOSED.includes(lead.status))
    .map((lead) => {
      const touched = new Date(lead.updatedAt || lead.createdAt).getTime();
      const idleMs = Number.isFinite(touched) ? Math.max(0, now - touched) : 0;
      return { lead, idleMs, level: heatLevel(idleMs) };
    })
    .sort((a, b) => b.idleMs - a.idleMs);
  const counts = { fresh: 0, cooling: 0, cold: 0 };
  for (const item of open) counts[item.level] += 1;
  return { total: open.length, counts, tiles: open.slice(0, HEAT_TILE_LIMIT) };
}
