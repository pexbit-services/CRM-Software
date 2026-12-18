import { Router } from 'express';
import { submitDemoRequest } from '../controllers/marketingController.js';

const router = Router();

/** Public marketing endpoints — no auth. */
router.post('/demo-request', submitDemoRequest);

export default router;
