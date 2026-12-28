import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import categoriaRoutes from './routes/categoriaRoutes.js';
import jugadorRoutes from './routes/jugadorRoutes.js';
import torneoRoutes from './routes/torneoRoutes.js';
import syncRoutes from './routes/syncRoutes.js';
import convocatoriaRoutes from './routes/convocatoriaRoutes.js';

dotenv.config();

for (const k of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'JWT_SECRET']) {
  if (!process.env[k]) {
    console.error(`Falta la variable de entorno ${k} (revisa tu archivo .env)`);
    process.exit(1);
  }
}

const app = express();
app.disable('x-powered-by');
// Saltos de proxy de confianza (hosting = 1). Con "true" cualquiera podría falsear su IP.
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' });
  next();
});

app.use(cors({
  origin: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000').split(',').map(s => s.trim()),
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));   // un torneo completo puede pesar varios cientos de KB

// Si el frontend está compilado (npm run build), este mismo servidor lo entrega
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist');
const hayFrontend = fs.existsSync(path.join(dist, 'index.html'));

app.get('/api', (req, res) => res.json({ message: 'API del Gestor de Torneos de Tenis de Mesa funcionando correctamente' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/auditoria', auditRoutes);
app.use('/api/categorias', categoriaRoutes);
app.use('/api/jugadores', jugadorRoutes);
app.use('/api/torneos', torneoRoutes);
app.use('/api/sync', syncRoutes);
app.use('/api/convocatorias', convocatoriaRoutes);

if (hayFrontend) {
  app.use(express.static(dist));
  // Cualquier ruta que no sea /api devuelve la app (navegación del lado del cliente)
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => res.json({ message: 'API funcionando. Compila el frontend con "npm run build" o usa "npm run dev".' }));
}

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// JSON mal formado, cuerpo demasiado grande, etc.
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status === 413 ? 'El cuerpo de la petición es demasiado grande' : (status >= 500 ? 'Error interno del servidor' : 'Petición inválida') });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}${hayFrontend ? ' (sirviendo el frontend compilado)' : ''}`));

export default app;
