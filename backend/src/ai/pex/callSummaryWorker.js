import { callSummaryLocalWritesAllowed } from './callSummaryStore.js';
import { processNextCallSummaryJob, purgeExpiredTranscripts } from './callSummaryPipeline.js';

let timer = null;

export function startCallSummaryWorker() {
  if (timer || process.env.NODE_ENV === 'test' || !callSummaryLocalWritesAllowed()) return;
  timer = setInterval(() => {
    processNextCallSummaryJob().catch(() => {});
  }, 4000);
  setInterval(
    () => {
      purgeExpiredTranscripts().catch(() => {});
    },
    60 * 60 * 1000
  );
  if (typeof timer.unref === 'function') timer.unref();
}
