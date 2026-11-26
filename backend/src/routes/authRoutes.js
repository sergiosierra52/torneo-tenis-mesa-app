import { Router } from 'express';
import {
  login, register, me, updateMyProfile, changeMyPassword, setSecurityQuestion,
  getSecurityQuestion, forgotPassword, getMySecurityQuestionController
} from '../controllers/authController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();

// Públicas
router.post('/login', login);
router.post('/register', register);
router.post('/security-question', getSecurityQuestion);   // flujo "olvidé mi contraseña"
router.post('/forgot-password', forgotPassword);

// Cualquier usuario autenticado (administrador o usuario)
router.get('/me', verifyToken, me);
router.patch('/me', verifyToken, updateMyProfile);
router.patch('/change-my-password', verifyToken, changeMyPassword);
router.get('/security-question/me', verifyToken, getMySecurityQuestionController);
router.patch('/security-question', verifyToken, setSecurityQuestion);

export default router;
