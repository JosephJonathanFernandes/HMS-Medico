import { Router } from 'express';
import { verifyToken, authorize } from '../../../common/index.js';
import { getAnalytics, getAuditLogs } from '../controllers/adminController.js';

const router = Router();

router.use(verifyToken, authorize('admin'));

router.get('/analytics', getAnalytics);
router.get('/audit-logs', getAuditLogs);

export default router;
