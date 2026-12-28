import { Router } from 'express';
import {
  login, register, me, updateMyProfile, changeMyPassword, setSecurityQuestion,
  getSecurityQuestion, forgotPassword, getMySecurityQuestionController
} from '../controllers/authController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { limitar } from '../middlewares/limiteMiddleware.js';
import { normNombre } from '../services/userService.js';

const router = Router();

const MINUTO = 60 * 1000;
// En el club todos comparten la misma red: el límite por IP es amplio y el fino va por cuenta
const porIp = limitar({ max: 200, ventanaMs: 10 * MINUTO });
const porCuenta = limitar({ max: 10, ventanaMs: MINUTO, clave: (req) => normNombre(req.body?.username), mensaje: 'Demasiados intentos con esa cuenta. Espera un minuto.' });
const registros = limitar({ max: 60, ventanaMs: 60 * MINUTO, mensaje: 'Se crearon muchas cuentas desde esta red. Intenta más tarde.' });

// Públicas
router.post('/login', porIp, porCuenta, login);
router.post('/register', registros, register);
router.post('/security-question', porIp, porCuenta, getSecurityQuestion);   // flujo "olvidé mi contraseña"
router.post('/forgot-password', porIp, porCuenta, forgotPassword);

// Cualquier usuario autenticado (administrador o usuario)
router.get('/me', verifyToken, me);
router.patch('/me', verifyToken, updateMyProfile);
router.patch('/change-my-password', verifyToken, changeMyPassword);
router.get('/security-question/me', verifyToken, getMySecurityQuestionController);
router.patch('/security-question', verifyToken, setSecurityQuestion);

export default router;
