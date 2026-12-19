import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireAIAccess } from '../middleware/aiGate.js';
import {
  getAiStatus,
  askAdvisor,
  listAiConversations,
  getAiConversation,
  suggestFollowUp,
  requestPulseReasoning,
  getJob,
  listJobs,
} from '../controllers/aiController.js';
import {
  getPexCatalog,
  savePexPreference,
  getPexPriorities,
  streamPexAnswer,
  savePexFeedback,
  getPexUsage,
  savePexProAccess,
  savePexCallSummaries,
  getPexCallTranscript,
  savePexCallSummaryFeedback,
  savePexShadowOptIn,
  listPexConversations,
  getPexConversation,
  deletePexConversation,
  confirmPexAction,
  rejectPexAction,
} from '../controllers/pexAiController.js';

const router = Router();

router.use(authenticate);

router.get('/status', getAiStatus);
router.get('/pex/catalog', getPexCatalog);
router.put('/pex/preference', savePexPreference);
router.get('/pex/priorities', getPexPriorities);
router.post('/pex/chat', streamPexAnswer);
router.post('/pex/feedback', savePexFeedback);
router.get('/pex/usage', getPexUsage);
router.put('/pex/pro-access', savePexProAccess);
router.put('/pex/call-summaries', savePexCallSummaries);
router.get('/pex/calls/:callId/transcript', getPexCallTranscript);
router.post('/pex/call-summaries/:id/feedback', savePexCallSummaryFeedback);
router.put('/pex/shadow-score', savePexShadowOptIn);
router.get('/pex/conversations', listPexConversations);
router.get('/pex/conversations/:id', getPexConversation);
router.delete('/pex/conversations/:id', deletePexConversation);
router.post('/pex/actions/:id/confirm', confirmPexAction);
router.post('/pex/actions/:id/reject', rejectPexAction);
router.get('/conversations', requireAIAccess, listAiConversations);
router.get('/conversations/:id', requireAIAccess, getAiConversation);
router.get('/jobs', requireAIAccess, listJobs);
router.get('/jobs/:jobId', requireAIAccess, getJob);
router.post('/advisor/ask', requireAIAccess, askAdvisor);
router.post('/follow-up-draft', requireAIAccess, suggestFollowUp);
router.post('/follow-up-draft/:leadId', requireAIAccess, suggestFollowUp);
router.post('/pulse/:leadId', requireAIAccess, requestPulseReasoning);

export default router;
