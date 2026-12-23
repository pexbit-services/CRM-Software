/** Pure helpers for the dashboard call stack and live activity. Real records only. */

export const PENDING_CALL_TIMEOUT_MS = 2 * 60 * 1000;
const CLOCK_SKEW_MS = 5000;

export function formatCallDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return mins ? `${mins}m ${secs}s` : `${secs}s`;
}

export function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function callOutcomeLabel(call) {
  if (!call) return '';
  if (call.callType === 'MISSED' || call.callStatus === 'MISSED') return 'Missed';
  if (call.callStatus === 'BUSY') return 'Busy';
  if (call.callStatus === 'FAILED') return 'Failed';
  return 'Answered';
}

export function timeAgo(value, now = Date.now()) {
  const at = new Date(value).getTime();
  if (!Number.isFinite(at)) return '';
  const mins = Math.floor(Math.max(0, now - at) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function latestCallByLead(calls = []) {
  const map = new Map();
  for (const call of calls) {
    const id = call?.leadId;
    if (!id) continue;
    const prev = map.get(String(id));
    if (!prev || new Date(call.callStartTime) > new Date(prev.callStartTime)) {
      map.set(String(id), call);
    }
  }
  return map;
}

/** A tapped call stays "Calling" until its record arrives or it times out. */
export function isCallPending(pending, latestCall, now = Date.now()) {
  if (!pending) return false;
  if (now - pending.startedAt > PENDING_CALL_TIMEOUT_MS) return false;
  if (!latestCall) return true;
  return new Date(latestCall.callStartTime).getTime() < pending.startedAt - CLOCK_SKEW_MS;
}

export function buildLiveActivity(
  { calls = [], notifications = [], leads = [], statusLabels = {} },
  limit = 6
) {
  const items = [];
  for (const call of calls) {
    const who = call.lead?.customerName || call.customerPhone || 'Unknown number';
    items.push({
      key: `call-${call.id}`,
      kind: 'call',
      title: `${callOutcomeLabel(call)} call · ${who}`,
      detail: [call.employee?.name, formatCallDuration(call.durationSeconds)]
        .filter(Boolean)
        .join(' · '),
      at: call.callStartTime,
      leadId: call.leadId || null,
    });
  }
  for (const note of notifications) {
    items.push({
      key: `note-${note.id}`,
      kind: 'alert',
      title: note.title,
      detail: note.message,
      at: note.createdAt,
      notification: note,
    });
  }
  for (const lead of leads) {
    items.push({
      key: `lead-${lead.id}`,
      kind: 'lead',
      title: lead.customerName || 'Customer',
      detail: statusLabels[lead.status] || lead.status || '',
      at: lead.updatedAt || lead.createdAt,
      leadId: lead.id,
    });
  }
  return items
    .filter((item) => item.at)
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, limit);
}
