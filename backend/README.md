# Backend · Gestor de Torneos de Tenis de Mesa

Mismo estilo que el backend de tu guía (Express 5, Supabase, JWT, bcrypt, bitácora),
adaptado a **dos roles**: `administrador` y `usuario`.

> Este backend forma parte del proyecto unido (carpeta `backend/`). La guía completa de ejecución está en el `README.md` de la raíz.

## 1. Instalación

1. Ejecuta primero `database/base_de_datos_roles.sql` en el SQL Editor de Supabase.
2. Copia `.env.example` como `.env` y completa tus claves de Supabase y un `JWT_SECRET` largo.
3. Instala y arranca:

```bash
npm install
npm run dev          # desarrollo (nodemon)   ·   npm start  → producción
```

Usuarios que crea el SQL: `admin / admin123*` (administrador) y `usuario / usuario123*` (usuario).
Para crear o restablecer un administrador desde la terminal:

```bash
ADMIN_USERNAME=admin ADMIN_PASSWORD='TuClaveSegura1*' npm run create-admin
```

## 2. Permisos por rol

| Módulo | administrador | usuario |
|---|:-:|:-:|
| Login, perfil propio, cambiar contraseña, pregunta de seguridad | ✅ | ✅ |
| Consultar categorías, jugadores y torneos | ✅ | ✅ |
| Crear / editar / eliminar categorías, jugadores y torneos | ✅ | ❌ |
| Usuarios (crear, editar, desactivar, eliminar, cambiar contraseña) | ✅ | ❌ |
| Bitácora de auditoría | ✅ | ❌ |
| Importar / exportar respaldo | ✅ | ❌ |

El rol se revisa **en cada petición** contra la base: si desactivas a un usuario o le cambias
el rol, el cambio se aplica al instante, sin esperar a que expire su token.

## 3. Endpoints

Todas las rutas (salvo las públicas) requieren `Authorization: Bearer <token>`.

**Auth** · `/api/auth`
- `POST /login` `{username, password}` → `{token, user}` *(pública)*
- `GET /me` · `PATCH /me` · `PATCH /change-my-password` `{current_password, new_password}`
- `GET /security-question/me` · `PATCH /security-question` `{pregunta_seguridad, respuesta_seguridad}`
- `POST /security-question` `{username}` · `POST /forgot-password` `{username, respuesta_seguridad, new_password}` *(públicas)*

**Usuarios** · `/api/users` *(solo administrador)*
- `GET /roles` · `GET /` · `GET /:id` · `POST /` `{nombre, apellido, email, username, password, rol_id}`
- `PUT|PATCH /:id` · `PATCH /:id/password` `{password}`
- `DELETE /:id` (desactiva) · `DELETE /:id/permanent` (elimina)

**Torneo** · lectura para ambos roles, escritura solo administrador
- `/api/categorias` — `GET`, `POST`, `PUT|PATCH /:id`, `DELETE /:id`
- `/api/jugadores` — `GET (?categoria_id=)`, `POST`, `PUT|PATCH /:id`, `DELETE /:id`
- `/api/torneos` — `GET` (resumen), `GET /completo` (todos con detalle), `GET /:id` (completo), `PUT /:id` (crea o actualiza), `DELETE /:id`

**Auditoría** · `GET /api/auditoria?modulo=&usuario_id=&limit=&offset=` y `GET /api/auditoria/:id`

**Respaldo** · `/api/sync` *(solo administrador)*
- `GET /exportar` → JSON con el **mismo formato** que «Descargar respaldo» de la app
- `POST /importar` ← sube ese mismo JSON a la base (no borra nada; reutiliza categorías por nombre)

## 4. Conectar la app del torneo

`PUT /api/torneos/:id` recibe el torneo **exactamente como lo guarda la app** en IndexedDB
(`{id, name, status, championId, runnerUpId, config, playersSnapshot, groups, bracket, ...}`),
y `GET /api/torneos/:id` lo devuelve igual. Así, en `sincronizarTorneoActual()` (app.js)
solo necesitas llamar a ese endpoint con `construirRegistroTorneo()`.
Para subir lo que ya tienes guardado: en la app descarga el respaldo JSON y envíalo a `POST /api/sync/importar`.

```bash
curl -X POST http://localhost:3001/api/auth/login -H "Content-Type: application/json" \
     -d '{"username":"admin","password":"admin123*"}'
curl http://localhost:3001/api/torneos -H "Authorization: Bearer EL_TOKEN"
```

## 5. Estructura

```
src/
├── server.js
├── config/supabase.js            cliente supabase / supabaseAdmin
├── constants/roles.js            'administrador' | 'usuario'
├── middlewares/authMiddleware.js verifyToken + authorizeRoles
├── routes/ → controllers/ → services/    (auth, users, audit, categorias, jugadores, torneos, sync)
├── utils/                        http.js (errores) · validators.js
└── scripts/createAdmin.js
```
