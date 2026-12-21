import { describe, it, expect } from 'vitest';
import {
  filterInbox,
  mentionsUser,
  relativeTime,
  shouldDismissSwipe,
} from '../../src/utils/notificationInbox';

const items = [
  { id: '1', title: 'New lead assigned', message: 'A lead was assigned to you.', isRead: false },
  { id: '2', title: 'Follow-up reminder', message: 'A follow-up is due today.', isRead: true },
  { id: '3', title: 'Team note', message: 'E2E Super Admin B asked for an update.', isRead: false },
];

describe('notification inbox', () => {
  it('filters all, unread, and mentions from real notification text', () => {
    expect(filterInbox(items, 'all', 'E2E Super Admin B')).toHaveLength(3);
    expect(filterInbox(items, 'unread', 'E2E Super Admin B').map((item) => item.id)).toEqual(['1', '3']);
    expect(filterInbox(items, 'mentions', 'E2E Super Admin B').map((item) => item.id)).toEqual(['3']);
    expect(mentionsUser(items[0], 'E2E Super Admin B')).toBe(false);
  });

  it('formats recent timestamps without inventing notification text', () => {
    const now = Date.parse('2026-12-21T10:00:00.000Z');
    expect(relativeTime('2026-12-21T09:48:00.000Z', now)).toBe('12 min ago');
    expect(relativeTime('2026-12-21T09:59:30.000Z', now)).toBe('Just now');
  });

  it('clears a notification only after a sideways swipe', () => {
    expect(shouldDismissSwipe(96, 10)).toBe(true);
    expect(shouldDismissSwipe(-96, 8)).toBe(true);
    expect(shouldDismissSwipe(40, 4)).toBe(false);
    expect(shouldDismissSwipe(90, 120)).toBe(false);
  });
});
