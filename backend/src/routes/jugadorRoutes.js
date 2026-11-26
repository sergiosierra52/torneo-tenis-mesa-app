import { Router } from 'express';
import { getJugadores, addJugador, editJugador, removeJugador } from '../controllers/catalogController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const soloAdmin = authorizeRoles(ROLES.ADMIN);

router.get('/', verifyToken, getJugadores);                        // administrador y usuario
router.post('/', verifyToken, soloAdmin, addJugador);
router.put('/:id', verifyToken, soloAdmin, editJugador);
router.patch('/:id', verifyToken, soloAdmin, editJugador);
router.delete('/:id', verifyToken, soloAdmin, removeJugador);

export default router;
