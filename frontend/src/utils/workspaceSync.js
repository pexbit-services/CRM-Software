import { syncApi } from '../api';
import { LIVE_SYNC_EVENT } from '../hooks/useLiveSync';

export const WORKSPACE_SYNC_CHANNEL = 'pexbit-workspace-sync';
export const WORKSPACE_SYNC_POLL_MS = 4000;
export const WORKSPACE_SYNC_FALLBACK_MS = 20000;

export function revisionChanged(previous, next) {
  if (!next || next === '0') return false;
  if (!previous) return false;
  return previous !== next;
}

function fireLiveSync(detail) {
  window.dispatchEvent(new CustomEvent(LIVE_SYNC_EVENT, { detail }));
}

export function announceLocalWorkspaceChange() {
  if (typeof window === 'undefined') return;
  fireLiveSync({ soft: true, local: true, at: Date.now() });
  try {
    const channel = new BroadcastChannel(WORKSPACE_SYNC_CHANNEL);
    channel.postMessage({ type: 'changed', at: Date.now() });
    channel.close();
  } catch {
    /* BroadcastChannel unsupported */
  }
}

/**
 * Watch the signed-in workspace and refresh this session when another
 * phone or laptop on the same account saves a change.
 */
export function startWorkspaceSync() {
  if (typeof window === 'undefined') return () => {};

  let stopped = false;
  let lastRevision = null;
  let failures = 0;
  let channel = null;

  const check = async () => {
    if (stopped || document.hidden) return;
    if (!localStorage.getItem('token')) return;
    try {
      const res = await syncApi.revision();
      const revision = res?.data?.data?.revision || '0';
      failures = 0;
      if (revisionChanged(lastRevision, revision)) {
        fireLiveSync({ soft: true, remote: true, at: Date.now() });
      }
      lastRevision = revision;
    } catch {
      failures += 1;
    }
  };

  const onVisible = () => {
    if (!document.hidden) void check();
  };

  const onChannel = (event) => {
    if (event?.data?.type === 'changed') {
      fireLiveSync({ soft: true, remote: true, at: Date.now() });
    }
  };

  try {
    channel = new BroadcastChannel(WORKSPACE_SYNC_CHANNEL);
    channel.addEventListener('message', onChannel);
  } catch {
    channel = null;
  }

  void check();
  const pollId = window.setInterval(() => void check(), WORKSPACE_SYNC_POLL_MS);
  const fallbackId = window.setInterval(() => {
    if (stopped || document.hidden || failures < 2) return;
    fireLiveSync({ soft: true, fallback: true, at: Date.now() });
  }, WORKSPACE_SYNC_FALLBACK_MS);
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('focus', onVisible);

  return () => {
    stopped = true;
    window.clearInterval(pollId);
    window.clearInterval(fallbackId);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('focus', onVisible);
    if (channel) {
      channel.removeEventListener('message', onChannel);
      channel.close();
    }
  };
}
