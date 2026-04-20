# IEAPES N1 — v2.0

Aplicación web para la gestión de la Iglesia Evangélica Apóstoles y Profetas de El
Salvador (núcleo 1). Incluye gestión de miembros, finanzas, cartas, predicaciones,
multimedia, peticiones y chat interno.

## Stack

- **Backend:** Node 20+, Express 4, better-sqlite3, JWT, Helmet, rate-limit.
- **Frontend:** React 18 + Vite, TailwindCSS, axios, recharts.
- **DB:** SQLite (archivo `backend/ieapes_n1.db`).

## Requisitos

- Node.js 20 LTS o superior
- npm 10+
- Build tools para compilar `better-sqlite3` (en Linux: `build-essential python3`; en
  Windows: `windows-build-tools`; en macOS: Xcode Command Line Tools).

## Puesta en marcha

### 1. Variables de entorno

Copia el ejemplo y edita los valores:

    cd backend
    cp .env.example .env

**Obligatorio:** define `JWT_SECRET` con una cadena aleatoria de al menos 32 caracteres.
Ejemplo para generarla:

    node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"

Variables soportadas:

| Variable         | Default                 | Descripción                                              |
| ---------------- | ----------------------- | -------------------------------------------------------- |
| `JWT_SECRET`     | *(obligatoria en prod)* | Firma de tokens JWT.                                     |
| `JWT_EXPIRES_IN` | `12h`                   | Expiración del JWT.                                      |
| `PORT`           | `4000`                  | Puerto HTTP.                                             |
| `NODE_ENV`       | `development`           | `development` o `production`.                            |
| `CORS_ORIGINS`   | `http://localhost:5173` | Lista separada por comas. Usa `*` solo en desarrollo.    |
| `SEED_DATA`      | `1` en dev, `0` en prod | Si siembra datos de ejemplo en la primera corrida.       |
| `LOG_LEVEL`      | `info`                  | `error` / `warn` / `info` / `debug`.                     |

### 2. Backend

    cd backend
    npm install
    npm start        # producción
    npm run dev      # dev con --watch

La base de datos se crea automáticamente en `backend/ieapes_n1.db` la primera vez
que el servidor arranca. En modo desarrollo se siembra un usuario pastor:

- **usuario:** `pastor` — **contraseña:** `CambiarEsto!123`

> Cambia esa contraseña inmediatamente tras el primer login.

### 3. Frontend

    cd frontend
    npm install
    npm run dev      # Vite dev server (puerto 5173)
    npm run build    # genera frontend/dist/

En producción, el backend sirve `frontend/dist/` automáticamente si existe, así
que basta con arrancar solo el backend tras construir el frontend.

## Roles

Jerarquía (mayor a menor):

    pastor > copastor > secretario > tesorero > sindico > multimedia >
    presidente_* > directora_biblica > lider_* > miembro

- **Finanzas completas:** pastor, copastor, secretario, tesorero, sindico.
- **Admin de usuarios:** pastor, copastor.
- **Sólo miembros** ven exclusivamente *sus propias* peticiones y donaciones.

## Endpoints clave

- `POST /api/auth/login` — acepta `{username|email|identifier, password}`.
- `POST /api/auth/register` — solo admin; exige contraseña ≥ 8 chars.
- `GET  /api/dashboard` — stats filtradas por rol.
- `GET  /api/audit-log` — sólo admin.
- `GET  /api/finanzas/mias` — donaciones del usuario autenticado.
- `GET  /api/health` — health-check.

## Seguridad

- JWT con payload mínimo (`{id, rol}`) y expiración corta.
- Bcrypt con 12 rondas en producción.
- Rate-limit: 300 req / 15 min general, 10 logins / 15 min.
- Helmet con `crossOriginResourcePolicy=cross-origin`.
- CORS con whitelist (`CORS_ORIGINS`).
- Audit log en tabla `audit_log`; intentos de login en `login_attempts`.
- Soft-delete en `finanzas` (columna `eliminado`).
- Contraseñas mínimo 8 caracteres.
- XSS: todas las ventanas de impresión pasan valores por `escapeHtml` / `safeUrl`.

## Despliegue

El proyecto es *single-process*: backend sirve la API (`/api/*`) y el frontend
estático. Ejecutar:

    cd frontend && npm run build
    cd ../backend && npm install --omit=dev && NODE_ENV=production npm start

Detrás de un proxy (nginx, Railway, etc.), el backend ya viene con
`app.set('trust proxy', 1)` para que `req.ip` y rate-limit funcionen.

## Cambios importantes v1 → v2

- Migración de `sql.js` (in-memory con `writeFileSync`) a `better-sqlite3` (WAL,
  transacciones, integridad garantizada).
- `JWT_SECRET` es obligatoria — antes usaba un fallback hardcodeado.
- `/register` requiere rol admin — antes cualquier sesión autenticada podía
  crear un pastor.
- Se eliminó el bloque `localStorage.ieapes_creds` que guardaba contraseñas en
  texto plano en el navegador.
- Dashboard filtrado por rol (miembros ya no ven balances de la iglesia).
- Seed gated por `SEED_DATA` — deshabilitado por defecto en producción.
- Todas las impresiones (recibos, informes, cartas) ahora usan `escapeHtml`.
- Contraseñas por defecto ahora son `CambiarEsto!123` (antes eran `password123`
  o `1234`) — deben cambiarse al primer login.
