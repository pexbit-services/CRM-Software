import { describe, expect, it } from 'vitest';
import {
  buildLiveActivity,
  isCallPending,
  latestCallByLead,
  PENDING_CALL_TIMEOUT_MS,
} from '../../src/utils/callActivity';
import { speakableText } from '../../src/utils/speakableText';
import { buildLeadHeat } from '../../src/utils/leadHeat';

const call = (id, leadId, at, extra = {}) => ({
  id,
  leadId,
  callStartTime: at,
  callType: 'OUTGOING',
  callStatus: 'ANSWERED',
  durationSeconds: 65,
  ...extra,
});

describe('call activity', () => {
  it('keeps the newest call for each customer', () => {
    const map = latestCallByLead([
      call('old', 'a', '2026-01-01T10:00:00Z'),
      call('new', 'a', '2026-01-01T11:00:00Z'),
    ]);
    expect(map.get('a').id).toBe('new');
  });

  it('shows calling until a newer record arrives or it times out', () => {
    const startedAt = Date.parse('2026-01-01T12:00:00Z');
    const pending = { id: 'a', startedAt };
    const before = call('1', 'a', '2026-01-01T11:00:00Z');
    const after = call('2', 'a', '2026-01-01T12:00:10Z');
    expect(isCallPending(pending, before, startedAt + 1000)).toBe(true);
    expect(isCallPending(pending, after, startedAt + 20000)).toBe(false);
    expect(isCallPending(pending, before, startedAt + PENDING_CALL_TIMEOUT_MS + 1)).toBe(false);
  });

  it('merges calls, alerts and customers newest first', () => {
    const items = buildLiveActivity({
      calls: [call('c', 'a', '2026-01-01T10:00:00Z', { lead: { customerName: 'Asha' } })],
      notifications: [{ id: 'n', title: 'New lead', createdAt: '2026-01-01T12:00:00Z' }],
      leads: [{ id: 'l', customerName: 'Ravi', updatedAt: '2026-01-01T11:00:00Z' }],
    });
    expect(items.map((item) => item.kind)).toEqual(['alert', 'lead', 'call']);
    expect(items[2].title).toBe('Answered call · Asha');
    expect(items[2].detail).toBe('1m 5s');
  });

  it('orders open customers by time untouched and skips closed ones', () => {
    const now = Date.parse('2026-01-10T00:00:00Z');
    const heat = buildLeadHeat(
      [
        { id: 'f', status: 'NEW', updatedAt: '2026-01-09T20:00:00Z' },
        { id: 'c', status: 'NEW', updatedAt: '2026-01-01T00:00:00Z' },
        { id: 'w', status: 'CONTACTED', updatedAt: '2026-01-08T00:00:00Z' },
        { id: 'done', status: 'CONVERTED', updatedAt: '2026-01-01T00:00:00Z' },
      ],
      now
    );
    expect(heat.tiles.map((item) => item.lead.id)).toEqual(['c', 'w', 'f']);
    expect(heat.counts).toEqual({ fresh: 1, cooling: 1, cold: 1 });
  });

  it('removes formatting before reading a reply aloud', () => {
    expect(speakableText('**Call** [Asha](/leads/1) `today`')).toBe('Call Asha today');
  });
});
