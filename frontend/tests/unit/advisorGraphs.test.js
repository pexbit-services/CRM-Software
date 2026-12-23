import { describe, expect, it } from 'vitest';
import { buildAdvisorState } from '../../src/utils/enterpriseAdvisorEngine';

describe('pipeline health graphs', () => {
  it('shows score parts that add up to the score', () => {
    const state = buildAdvisorState({ data: { totalLeads: 10, conversionRate: 0 } });
    expect(state.healthScore).toBe(56);
    expect(state.scoreParts.map((part) => part.points)).toEqual([68, -16, 4]);
  });

  it('gives each focus item real numbers to plot', () => {
    const state = buildAdvisorState({
      data: {
        totalLeads: 41,
        sourceBreakdown: [{ source: 'MANUAL', count: 41 }],
        employeePerformance: [
          { id: 'a', name: 'A', leads: 30 },
          { id: 'b', name: 'B', leads: 11 },
        ],
      },
    });
    const values = Object.fromEntries(
      state.missions.map((mission) => [mission.id, mission.chart.rows.map((row) => row.value)])
    );
    expect(values['scale-source']).toEqual([41]);
    expect(values['balance-team']).toEqual([30, 11]);
  });
});
