import { Router } from 'express';
import { listAuditLogs, getAuditLogDetail } from '../controllers/auditController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
router.use(verifyToken, authorizeRoles(ROLES.ADMIN));

router.get('/', listAuditLogs);
router.get('/:id', getAuditLogDetail);

export default router;
