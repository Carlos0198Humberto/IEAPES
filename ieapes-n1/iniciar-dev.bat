@echo off
chcp 65001 > nul 2>&1
setlocal enableextensions enabledelayedexpansion

set "ROOT_DIR=%~dp0"
set "BACKEND_DIR=%ROOT_DIR%backend"
set "FRONTEND_DIR=%ROOT_DIR%frontend"

echo.
echo  ========================================
echo   IEAPES N1 - Modo DESARROLLO
echo   (recarga en caliente del frontend)
echo  ========================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo  [ERROR] Node.js no esta instalado. https://nodejs.org
  pause & exit /b 1
)

REM Crear .env si falta
if not exist "%BACKEND_DIR%\.env" (
  for /f "tokens=*" %%s in ('node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"') do set GEN_SECRET=%%s
  (
    echo JWT_SECRET=!GEN_SECRET!
    echo PORT=3002
    echo NODE_ENV=development
    echo CORS_ORIGINS=http://localhost:5173,http://localhost:4173
    echo JWT_EXPIRES_IN=12h
    echo SEED_DATA=true
    echo LOG_LEVEL=debug
  ) > "%BACKEND_DIR%\.env"
  echo  [OK] backend\.env creado
)

REM Instalar deps si faltan
if not exist "%BACKEND_DIR%\node_modules\node-sqlite3-wasm" (
  echo  [..] Instalando backend...
  pushd "%BACKEND_DIR%"
  call npm install || (popd & pause & exit /b 1)
  popd
)
if not exist "%FRONTEND_DIR%\node_modules\vite" (
  echo  [..] Instalando frontend...
  pushd "%FRONTEND_DIR%"
  call npm install || (popd & pause & exit /b 1)
  popd
)

echo.
echo  Abriendo backend en ventana nueva...
start "IEAPES Backend :3002" cmd /k "cd /d "%BACKEND_DIR%" && node src/server.js"

echo  Abriendo frontend Vite en ventana nueva...
start "IEAPES Frontend :5173" cmd /k "cd /d "%FRONTEND_DIR%" && npm run dev"

echo.
echo  ========================================
echo   DESARROLLO ACTIVO
echo  ========================================
echo.
echo   Frontend (con hot-reload):  http://localhost:5173
echo   API backend:                http://localhost:3002/api
echo.
echo   Cuentas (primer login, CAMBIALAS):
echo     pastor / CambiarEsto!123
echo     secretario / CambiarEsto!123
echo     pedroIEAPES / CambiarEsto!123
echo.
echo   Cierra las ventanas "IEAPES Backend" e "IEAPES Frontend"
echo   para detener el sistema.
echo  ========================================
echo.
pause
endlocal
