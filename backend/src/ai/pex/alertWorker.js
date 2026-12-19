import { alertLocalWritesAllowed } from './alertStore.js';
import { escalateOpenMissedCalls } from './missedCallAlerts.js';
import { runHealthPassAll } from './healthMonitor.js';
import { runDailyInsights } from './dailyInsights.js';

let started = false;

export function startAlertWorkers() {
  if (started || process.env.NODE_ENV === 'test' || !alertLocalWritesAllowed()) return;
  started = true;
  const tick = () => {
    escalateOpenMissedCalls().catch(() => {});
    runDailyInsights().catch(() => {});
  };
  const health = () => {
    runHealthPassAll().catch(() => {});
  };
  setInterval(tick, 30 * 1000);
  setInterval(health, 3 * 60 * 1000);
  tick();
  health();
}
