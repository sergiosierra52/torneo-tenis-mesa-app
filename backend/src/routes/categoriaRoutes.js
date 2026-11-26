import { Router } from 'express';
import { getCategorias, addCategoria, editCategoria, removeCategoria } from '../controllers/catalogController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
const soloAdmin = authorizeRoles(ROLES.ADMIN);

router.get('/', verifyToken, getCategorias);                       // administrador y usuario
router.post('/', verifyToken, soloAdmin, addCategoria);
router.put('/:id', verifyToken, soloAdmin, editCategoria);
router.patch('/:id', verifyToken, soloAdmin, editCategoria);
router.delete('/:id', verifyToken, soloAdmin, removeCategoria);

export default router;
