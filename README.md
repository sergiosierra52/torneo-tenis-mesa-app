# 🏓 Gestor de Torneos de Tenis de Mesa

Proyecto único con **backend** (Node + Express + Supabase) y **frontend** (React + Vite + Tailwind),
con login y dos roles:

| Rol | Qué puede hacer |
|---|---|
| **administrador** | Todo: registrar jugadores y categorías, sorteo equilibrado, resultados, edición manual de clasificados y grupos, historial, enfrentamientos, usuarios, auditoría, exportar y respaldos. |
| **usuario** (jugador) | Ve su cuadro, anota los resultados de los partidos de su grupo y de sus cruces, y sabe si clasificó. También consulta el torneo en vivo (se refresca solo cada 15 s), historial, enfrentamientos, jugadores y categorías. |

```
torneo-tenis-mesa-app/
├── database/base_de_datos_roles.sql   ← se ejecuta UNA vez en Supabase
├── backend/                           ← API (puerto 3001)
├── frontend/                          ← React + Vite (puerto 5173 en desarrollo)
└── package.json                       ← scripts para ejecutar todo junto
```

## 1. Requisitos
- **Node.js 18 o superior** (https://nodejs.org)
- Un proyecto de **Supabase** (gratis en https://supabase.com)

## 2. Crear la base de datos (una sola vez)
1. En Supabase abre **SQL Editor → New query**.
2. Pega todo el contenido de `database/base_de_datos_roles.sql` y pulsa **Run**
   (si pregunta, elige *Run and enable RLS*).
3. Se crean las tablas, las 4 categorías iniciales y dos cuentas:

   | Usuario | Contraseña | Rol |
   |---|---|---|
   | `admin` | `admin123*` | administrador |
   | `usuario` | `usuario123*` | usuario |

   ⚠️ Cambia estas contraseñas desde la app (botón de perfil) apenas entres.

Si ya configuraste la base de datos anteriormente, ejecuta en Supabase SQL Editor las migraciones `database/migracion_convocatorias.sql` y `database/migracion_cupo_convocatorias.sql` para habilitar convocatorias y aplicar el límite de inscripciones.

## 3. Configurar el backend
1. Copia `backend/.env.example` como `backend/.env`.
2. En Supabase → **Project Settings → API** copia: `Project URL` y las claves `anon` y `service_role`.
3. Completa `backend/.env`:

```
PORT=3001
SUPABASE_URL=https://TU-PROYECTO.supabase.co
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...      ← solo en el backend, nunca en el frontend
JWT_SECRET=una_clave_larga_y_secreta
JWT_EXPIRES_IN=2h
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
TRUST_PROXY=1                      ← opcional: proxies delante del servidor (0 si no hay)
```

## 4. Instalar y ejecutar

**Desarrollo** (recarga automática):
```bash
npm run install:all     # instala raíz + backend + frontend
npm run dev             # arranca API y web juntos
```
Abre **http://localhost:5173** e inicia sesión.

**Producción / uso normal** (un solo servidor):
```bash
npm run install:all
npm run build           # compila el frontend
npm start               # sirve API + app en http://localhost:3001
```

Para crear o restablecer un administrador desde la terminal:
```bash
cd backend
ADMIN_USERNAME=admin ADMIN_PASSWORD='TuClaveSegura1*' npm run create-admin
```

## 5. Cómo funciona
- **Datos en el servidor:** jugadores, categorías y torneos viven en Supabase; ya no dependen del navegador.
- **Autoguardado:** cada cambio del torneo en curso se envía al servidor y también queda en el navegador del administrador.
- **Anti-repetición:** el sorteo consulta el historial de torneos finalizados del servidor.
- **Usuarios y auditoría:** el administrador gestiona cuentas y ve la bitácora en *Administración → Usuarios / Auditoría*.
- **Convocatorias:** cualquier visitante puede ver los torneos publicados y crear una cuenta; los usuarios registrados se inscriben desde la app. El administrador crea y publica convocatorias en *Administración → Publicar torneos* y consulta la lista de inscritos.
- **Importar lo que ya tenías:** *Administración → Exportar y datos → Importar respaldo* acepta el JSON que descargabas de la versión anterior.

- **Registro de jugadores:** solo piden nombre completo y una contraseña de mínimo 4 caracteres (los administradores, 8). La cuenta queda **pendiente** hasta que el administrador la aprueba en *Administración → Usuarios*.
- **Mesas:** el administrador indica cuántas mesas hay (al sortear o con − / + en la vista *Mesas*); sin indicarlo, hay una por grupo. Cada mesa muestra quién juega, quién sigue, los resultados y la clasificación. Si hay más grupos que mesas, los grupos comparten mesa y se alternan.
- **Vista del jugador:** arriba están las pestañas Mesas, Fase de grupos, Eliminación directa, Ranking y Próximos torneos (con el número de inscripciones abiertas). *Mesas* es un coliseo con todas las mesas juntas; las imágenes se generan en `frontend/herramientas/escena3d`.
- **Mandar un partido a otra mesa (administrador):** en una mesa libre, *Traer aquí*; o desde la mesa del partido, *Mandar a…*. Al jugador le aparece «¡Ya tienes mesa!». Nadie queda en dos mesas a la vez y el partido se puede devolver a su mesa.
- **Sets por fase:** el administrador elige 2 de 3, 3 de 5, 4 de 7 o *Libre* para grupos, eliminación, semifinal y final, en el registro o después en cada fase. El marcador debe cumplir el formato; los torneos anteriores quedan en *Libre*.
- **Figuras de los jugadores:** en la mesa sale un hombre o una mujer según el primer nombre. Es una sugerencia: el administrador la cambia dentro de la mesa, bajo el nombre, y se recuerda en los siguientes torneos.
- **Modo oscuro:** se cambia con el botón de luna o sol y queda guardado en cada dispositivo. El PNG, el PDF y la impresión salen siempre en claro.
- **Por revisar:** lo que anota un jugador cuenta de inmediato y aparece en *Mesas* para que el administrador lo confirme o lo corrija.
- **Ranking:** puntos tipo Elo calculados con todos los torneos guardados. Cada jugador arranca con los puntos de su primera categoría (1000 la más baja, +200 por cada nivel) y desde 5 partidos se sugiere subir o bajar. El cambio lo aplica el administrador en *Administración → Ranking*.
- **Mi cuadro:** la cuenta se une al jugador por el **nombre completo** (sin importar tildes ni mayúsculas), así que debe ser igual al de la inscripción. En grupos anota cualquier jugador del grupo; en eliminación, solo los dos rivales. Un resultado guardado solo lo corrige el administrador, y queda en la auditoría quién lo anotó.
- **Guardado simultáneo:** si un jugador anota mientras el administrador trabaja, los cambios de ambos se combinan.
- **Intentos fallidos:** a los 3 fallos la cuenta se bloquea 10 s, a los 6, 1 min, y desde el noveno, 5 min (a los administradores siempre 10 s).
- **Nombre del jugador:** solo lo cambia el administrador, porque define qué partidos puede anotar.

## 6. Pruebas
```bash
cd frontend && npm test      # pruebas de la lógica del torneo (sorteo, cuadro, ediciones manuales)
```

## 7. Solución de problemas
| Síntoma | Causa probable |
|---|---|
| «No se pudo conectar con el servidor» | El backend no está corriendo (`npm run dev`) o el puerto es otro. |
| Falla al iniciar con «Falta la variable…» | Falta completar `backend/.env`. |
| Login correcto pero no carga datos | No se ejecutó `base_de_datos_roles.sql` o la `service_role` es incorrecta. |
| «Falta una tabla en Supabase» | Ejecuta `database/migracion_convocatorias.sql` en SQL Editor; para habilitar las inscripciones ejecuta después `database/migracion_cupo_convocatorias.sql`. |
| «Cuenta bloqueada temporalmente» | 3 o más intentos fallidos: espera el tiempo que indica el mensaje. |
| «Tu cuenta está pendiente» | El administrador debe aprobarla en *Administración → Usuarios*. |
| «No encontramos tus partidos» | El nombre de la cuenta no es igual al de la inscripción. |
