export const INBOX_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'mentions', label: 'Mentions' },
];

export function relativeTime(value, now = Date.now()) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return '';
  const diff = Math.max(0, now - time);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(time).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function mentionsUser(notification, userName) {
  const name = String(userName || '')
    .trim()
    .toLowerCase();
  if (!name) return false;
  const haystack = `${notification?.title || ''} ${notification?.message || ''}`.toLowerCase();
  return haystack.includes(name);
}

export function filterInbox(items, tab, userName) {
  const list = Array.isArray(items) ? items : [];
  if (tab === 'unread') return list.filter((item) => !item.isRead);
  if (tab === 'mentions') return list.filter((item) => mentionsUser(item, userName));
  return list;
}

export function shouldDismissSwipe(dx, dy, threshold = 88) {
  return Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy);
}
