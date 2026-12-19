const STORE_KEY = 'crm-app-build';
const CHECK_MS = 60000;

export function nextBuildAction(storedId, remoteId) {
  if (!remoteId || remoteId === 'local') {
    return { store: storedId || null, reload: false };
  }
  if (!storedId) return { store: remoteId, reload: false };
  if (storedId !== remoteId) return { store: remoteId, reload: true };
  return { store: storedId, reload: false };
}

function userIsTyping() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function startSilentAppRefresh() {
  if (typeof window === 'undefined') return () => {};

  let stopped = false;
  let pendingReload = false;

  const apply = (remoteId) => {
    const storedId = sessionStorage.getItem(STORE_KEY);
    const action = nextBuildAction(storedId, remoteId);
    if (action.store) sessionStorage.setItem(STORE_KEY, action.store);
    if (!action.reload) return;
    if (userIsTyping()) {
      pendingReload = true;
      return;
    }
    window.location.reload();
  };

  const check = async () => {
    if (stopped || document.hidden) return;
    if (pendingReload && !userIsTyping()) {
      window.location.reload();
      return;
    }
    try {
      const res = await fetch(`/app-version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      apply(typeof data?.id === 'string' ? data.id : '');
    } catch {
      /* offline or blocked — keep the current screen */
    }
  };

  const onVis = () => {
    if (!document.hidden) void check();
  };

  void check();
  const timer = window.setInterval(() => void check(), CHECK_MS);
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('focus', onVis);

  return () => {
    stopped = true;
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('focus', onVis);
  };
}
