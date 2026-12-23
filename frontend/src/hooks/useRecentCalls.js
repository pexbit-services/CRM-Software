import { useCallback, useEffect, useState } from 'react';
import { callsApi } from '../api';
import { useLiveSync } from './useLiveSync';

const CALL_POLL_MS = 20000;

/** Latest role-scoped call records, refreshed on workspace changes and a light poll. */
export function useRecentCalls(enabled) {
  const [calls, setCalls] = useState([]);

  const reload = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await callsApi.list({ limit: 50, page: 1 });
      setCalls(res.data?.data || []);
    } catch {
      /* keep the last list; the next pulse retries */
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setCalls([]);
      return;
    }
    void reload();
    // Provider webhooks add call records without moving the workspace revision.
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void reload();
    }, CALL_POLL_MS);
    return () => window.clearInterval(timer);
  }, [enabled, reload]);

  useLiveSync(() => void reload(), { enabled });

  return { calls, reload };
}
