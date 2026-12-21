import { Router } from 'express';
import { getWorkspaceRevision } from '../controllers/syncController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/revision', getWorkspaceRevision);

export default router;
