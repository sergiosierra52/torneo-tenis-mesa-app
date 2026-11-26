import { Router } from 'express';
import { getTorneos, getTorneosCompletos, getTorneoDetalle, putTorneo, removeTorneo } from '../controllers/torneoController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const soloAdmin = authorizeRoles(ROLES.ADMIN);

router.get('/', verifyToken, getTorneos);                          // administrador y usuario
router.get('/completo', verifyToken, getTorneosCompletos);        // antes de /:id
router.get('/:id', verifyToken, getTorneoDetalle);
router.put('/:id', verifyToken, soloAdmin, putTorneo);             // crea o actualiza
router.delete('/:id', verifyToken, soloAdmin, removeTorneo);

export default router;
