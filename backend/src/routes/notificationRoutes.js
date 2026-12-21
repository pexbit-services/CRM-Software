import { Router } from 'express';
import {
  listNotifications,
  poll,
  readNotification,
  readAllNotifications,
  removeNotification,
  clearAllNotifications,
  broadcastNotice,
  shareReport,
  systemStatus,
  markMissedHandled,
  saveDailyPref,
} from '../controllers/notificationController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', listNotifications);
router.get('/poll', poll);
router.get('/system-status', systemStatus);
router.put('/daily-pref', saveDailyPref);
router.post('/broadcast', authorize('SUPER_ADMIN'), broadcastNotice);
router.post('/share-report', authorize('SUPER_ADMIN', 'MANAGER'), shareReport);
router.patch('/read-all', readAllNotifications);
router.delete('/clear', clearAllNotifications);
router.patch('/:id/read', readNotification);
router.delete('/:id', removeNotification);
router.post('/:id/handled', markMissedHandled);

export default router;
