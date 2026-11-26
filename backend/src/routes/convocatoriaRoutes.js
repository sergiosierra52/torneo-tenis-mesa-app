import { Router } from 'express';
import {
  getPublicas, getAdmin, postConvocatoria, patchPublicacion,
  postInscripcion, getInscritos
} from '../controllers/convocatoriaController.js';
import { verifyToken, authorizeRoles, optionalVerifyToken } from '../middlewares/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const soloAdmin = [verifyToken, authorizeRoles(ROLES.ADMIN)];

router.get('/', optionalVerifyToken, getPublicas);
router.get('/admin', ...soloAdmin, getAdmin);
router.post('/', ...soloAdmin, postConvocatoria);
router.patch('/:id/publicacion', ...soloAdmin, patchPublicacion);
router.get('/:id/inscritos', ...soloAdmin, getInscritos);
router.post('/:id/inscripciones', verifyToken, postInscripcion);

export default router;