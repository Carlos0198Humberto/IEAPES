# Cómo iniciar la aplicación

Esta versión usa **node-sqlite3-wasm** (SQLite en WebAssembly), así que
**no se compila nada en nativo**. Cualquier Node 18, 20, 22 o 24
funciona sin Visual Studio Build Tools.

## Modo fácil (Windows)

1. Asegúrate de tener **Node.js 18 o superior**. Descárgalo de
   https://nodejs.org si no lo tienes (tanto LTS como Current sirven).
2. Haz **doble clic** en `iniciar.bat` (en esta misma carpeta).
3. La primera vez tardará 1–2 minutos en:
   - Crear `backend\.env` con un `JWT_SECRET` aleatorio.
   - Instalar dependencias del backend (sin compilación).
   - Instalar dependencias del frontend y compilarlo.
4. Cuando veas **"SERVIDOR LISTO"**, abre el navegador en
   `http://localhost:3002`.
5. Inicia sesión con:
   - Usuario: `pastor`
   - Contraseña: `CambiarEsto!123`

Cambia la contraseña de pastor **inmediatamente** desde la pantalla
de perfil.

---

## Modo manual (si `iniciar.bat` no funciona)

Abre PowerShell en la carpeta del proyecto y ejecuta:

```powershell
cd backend
npm install
cd ..\frontend
npm install
npm run build
cd ..\backend
node src/server.js
```

Si es la primera vez y no existe `backend\.env`, créalo antes del último
paso con este comando (en la carpeta `backend`):

```powershell
node -e "require('fs').writeFileSync('.env','JWT_SECRET='+require('crypto').randomBytes(48).toString('hex')+'`nPORT=3002`nNODE_ENV=development`nCORS_ORIGINS=http://localhost:5173,http://localhost:4173,http://localhost:3002`nJWT_EXPIRES_IN=12h`nSEED_DATA=true`nLOG_LEVEL=info')"
```

---

## Modo desarrollo (con recarga en caliente)

Haz doble clic en `iniciar-dev.bat`. Se abrirán dos ventanas:

- **Backend** en `http://localhost:3002` (API en `/api/*`).
- **Frontend Vite** en `http://localhost:5173` (hot reload al editar archivos).

Abre `http://localhost:5173` en el navegador. Cuando edites código del frontend,
la página se recargará automáticamente.

---

## Si vienes de una instalación anterior que falló

Si ya intentaste correr `iniciar.bat` antes y quedó todo roto (errores
de `better-sqlite3`, `node-gyp`, `EPERM`, etc.), **borra tres cosas**
antes de volver a intentar:

1. La carpeta `backend\node_modules` completa
2. El archivo `backend\package-lock.json`
3. El archivo `backend\ieapes_n1.db` (si existe — se regenerará con
   los datos demo)

En PowerShell desde la carpeta del proyecto:

```powershell
cd backend
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item package-lock.json, ieapes_n1.db, ieapes_n1.db-journal -ErrorAction SilentlyContinue
npm install
```

Luego sigue con el frontend como en el modo manual de arriba.

---

## ¿Qué pasa si falla?

### "Node.js no está instalado"
Instala Node desde https://nodejs.org (cualquier versión 18+) y reinicia
la terminal.

### `npm ERR code ENOENT — no such file or directory, open 'C:\...\package.json'`
Estás corriendo `npm` desde una carpeta sin `package.json`. El proyecto
tiene un `package.json` **en cada subcarpeta** (`backend\` y `frontend\`).
Navega a la carpeta correcta primero:
```powershell
cd ruta\al\proyecto\ieapes-n1\backend
```

### Puerto 3002 ocupado (`EADDRINUSE`)
Edita `backend\.env` y cambia `PORT=3002` a otro valor libre, por
ejemplo `PORT=4000`. Luego reinicia.

### "CORS bloqueado"
Si abres el frontend desde un puerto distinto, agrégalo a `CORS_ORIGINS`
en `backend\.env`:
```
CORS_ORIGINS=http://localhost:5173,http://localhost:4173,http://localhost:8080
```

### Pantalla blanca / error en navegador
Abre DevTools (F12), ve a la pestaña **Console**, y mira el error en
rojo. Los errores de red aparecen en la pestaña **Network** (status 4xx
o 5xx).

---

## Cuentas iniciales de demo

Todas tienen la misma contraseña: `CambiarEsto!123`

| Rol        | Usuario       |
| ---------- | ------------- |
| Pastor     | `pastor`      |
| Co-Pastor  | `copastor`    |
| Secretario | `secretario`  |
| Tesorero   | `tesorero`    |
| Síndico    | `sindico`     |
| Multimedia | `multimedia`  |
| Miembro    | `pedroIEAPES` |

**Cambia estas contraseñas el primer día.** Son solo para demo.

Si quieres empezar con la base de datos vacía (sin datos demo), edita
`backend\.env` y pon `SEED_DATA=false` antes de la primera corrida.
También puedes borrar `backend\ieapes_n1.db` para resetear todo.

---

## Detener la aplicación

- **Modo producción (`iniciar.bat`):** Ctrl+C en la ventana del servidor.
- **Modo dev (`iniciar-dev.bat`):** cierra las ventanas "IEAPES Backend"
  e "IEAPES Frontend".
