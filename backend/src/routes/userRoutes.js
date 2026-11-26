import { Router } from 'express';
import {
  listUsers, listRoles, getUser, addUser, editUser, editUserPartial,
  removeUser, permanentRemoveUser, changeUserPassword
} from '../controllers/userController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

// Todo el módulo es exclusivo del administrador
router.use(verifyToken, authorizeRoles(ROLES.ADMIN));

router.get('/roles', listRoles);              // debe ir antes de /:id
router.get('/', listUsers);
router.get('/:id', getUser);
router.post('/', addUser);
router.put('/:id', editUser);
router.patch('/:id', editUserPartial);
router.patch('/:id/password', changeUserPassword);
router.delete('/:id', removeUser);            // desactiva
router.delete('/:id/permanent', permanentRemoveUser);

export default router;
