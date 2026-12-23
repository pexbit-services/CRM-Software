import { describe, expect, it } from 'vitest';
import { buildSankey, buildSeries, OTHER_LABEL } from '../../src/utils/chartData';

const bySource = (row) => row.source;
const byStatus = (row) => row.status;

describe('dashboard graph data', () => {
  it('links sources to stages and adds matching counts', () => {
    const { nodes, links } = buildSankey(
      [
        { source: 'WEB', status: 'NEW', count: 2 },
        { source: 'WEB', status: 'NEW', count: 3 },
        { source: 'ADS', status: 'CONTACTED', count: 1 },
      ],
      bySource,
      byStatus
    );
    expect(nodes.map((node) => node.name)).toEqual(['WEB', 'ADS', 'NEW', 'CONTACTED']);
    expect(links).toEqual([
      { source: 0, target: 2, value: 5, colorIndex: 0 },
      { source: 1, target: 3, value: 1, colorIndex: 1 },
    ]);
  });

  it('folds a long tail into Other', () => {
    const rows = Array.from({ length: 9 }, (_, i) => ({ source: `s${i}`, status: 'NEW' }));
    const { nodes } = buildSankey(rows, bySource, byStatus);
    expect(nodes.filter((node) => node.side === 'from')).toHaveLength(7);
    expect(nodes[6].name).toBe(OTHER_LABEL);
  });

  it('counts new customers per day for each group', () => {
    const { points, keys, total } = buildSeries(
      [
        { day: 0, source: 'WEB' },
        { day: 1, source: 'WEB' },
        { day: 1, source: 'ADS' },
        { day: -1, source: 'ADS' },
      ],
      [{ label: 'Mon' }, { label: 'Tue' }],
      bySource
    );
    expect(keys.sort()).toEqual(['ADS', 'WEB']);
    expect(points[1]).toEqual({ label: 'Tue', WEB: 1, ADS: 1 });
    expect(total).toBe(3);
  });
});
