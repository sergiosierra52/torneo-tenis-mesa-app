import { Router } from 'express';
import { exportar, importar } from '../controllers/syncController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
router.use(verifyToken, authorizeRoles(ROLES.ADMIN));

router.get('/exportar', exportar);     // mismo formato que el respaldo JSON de la app
router.post('/importar', importar);    // sube un respaldo JSON de la app a la base

export default router;
