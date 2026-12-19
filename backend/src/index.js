import app from './app.js';
import { env } from './config/env.js';
import { brand } from './config/brand.js';
import { runStartupHealthCheck } from './ai/pex/registry.js';
import { startAiConversationCleanup } from './ai/pex/cleanup.js';
import { startPexRagWorker } from './ai/pex/ragWorker.js';
import { startCallSummaryWorker } from './ai/pex/callSummaryWorker.js';
import { startAlertWorkers } from './ai/pex/alertWorker.js';

runStartupHealthCheck();
if (process.env.NODE_ENV !== 'test') {
  startAiConversationCleanup();
  startPexRagWorker();
  startCallSummaryWorker();
  startAlertWorkers();
}

const PORT = env.port;
app.listen(PORT, () => {
  console.log(`${brand.name} API running on http://localhost:${PORT}`);
});
