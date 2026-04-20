@echo off
chcp 65001 > nul 2>&1
setlocal enableextensions enabledelayedexpansion

set "ROOT_DIR=%~dp0"
set "BACKEND_DIR=%ROOT_DIR%backend"
set "FRONTEND_DIR=%ROOT_DIR%frontend"

echo.
echo  ========================================
echo   IEAPES N1 - Sistema de Gestion v2.0
echo   Iglesia Apostoles y Profetas
echo  ========================================
echo.

REM ---- 1. Verificar Node.js ----
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo  [ERROR] Node.js no esta instalado.
  echo         Descargalo desde: https://nodejs.org  (version LTS o Current)
  echo         Cualquier version 18 o superior funciona.
  pause
  exit /b 1
)

for /f "tokens=*" %%v in ('node --version') do set NODE_VERSION=%%v
echo  [OK] Node.js !NODE_VERSION! detectado

REM ---- 2. Generar backend\.env si no existe ----
if not exist "%BACKEND_DIR%\.env" (
  echo  [..] Generando backend\.env con JWT_SECRET aleatorio...
  for /f "tokens=*" %%s in ('node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"') do set GEN_SECRET=%%s
  (
    echo JWT_SECRET=!GEN_SECRET!
    echo PORT=3002
    echo NODE_ENV=development
    echo CORS_ORIGINS=http://localhost:5173,http://localhost:4173,http://localhost:3002
    echo JWT_EXPIRES_IN=12h
    echo SEED_DATA=true
    echo LOG_LEVEL=info
  ) > "%BACKEND_DIR%\.env"
  echo  [OK] backend\.env creado
) else (
  echo  [OK] backend\.env ya existe
)

REM ---- 3. Instalar dependencias del backend ----
REM node-sqlite3-wasm es WASM puro: NO requiere compilacion nativa
REM ni Visual Studio. Solo descarga archivos JS normales.
if not exist "%BACKEND_DIR%\node_modules\node-sqlite3-wasm" (
  echo.
  echo  [..] Instalando dependencias del backend (1-2 min)
  pushd "%BACKEND_DIR%"
  call npm install
  if errorlevel 1 (
    popd
    echo.
    echo  [ERROR] Fallo npm install en el backend.
    echo.
    echo  Posibles causas:
    echo   - Sin conexion a internet
    echo   - Permisos denegados en la carpeta
    echo   - Antivirus bloqueando la descarga
    echo.
    pause
    exit /b 1
  )
  popd
  echo  [OK] Dependencias del backend listas
) else (
  echo  [OK] Dependencias del backend ya instaladas
)

REM ---- 4. Construir frontend si dist no existe ----
if not exist "%FRONTEND_DIR%\dist\index.html" (
  echo.
  echo  [..] Instalando dependencias del frontend...
  pushd "%FRONTEND_DIR%"
  if not exist "node_modules" (
    call npm install
    if errorlevel 1 (
      popd
      echo  [ERROR] Fallo npm install en el frontend.
      pause
      exit /b 1
    )
  )
  echo  [..] Compilando frontend (Vite build)...
  call npm run build
  if errorlevel 1 (
    popd
    echo  [ERROR] Fallo la compilacion del frontend.
    pause
    exit /b 1
  )
  popd
  echo  [OK] Frontend compilado
) else (
  echo  [OK] Frontend ya esta compilado
)

REM ---- 5. Arrancar backend ----
echo.
echo  ========================================
echo   SERVIDOR LISTO
echo  ========================================
echo.
echo   Abrir en el navegador:
echo     http://localhost:3002
echo.
echo   Desde celular (misma red WiFi):
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /R "IPv4.*192\|IPv4.*10\." 2^>nul') do (
  for /f "tokens=1" %%b in ("%%a") do echo     http://%%b:3002
)
echo.
echo   CUENTAS INICIALES (cambia las contrasenas al primer login):
echo     Pastor:      usuario  pastor        / CambiarEsto!123
echo     Co-Pastor:   usuario  copastor      / CambiarEsto!123
echo     Secretario:  usuario  secretario    / CambiarEsto!123
echo     Tesorero:    usuario  tesorero      / CambiarEsto!123
echo     Sindico:     usuario  sindico       / CambiarEsto!123
echo     Multimedia:  usuario  multimedia    / CambiarEsto!123
echo     Miembro:     usuario  pedroIEAPES   / CambiarEsto!123
echo.
echo   Ctrl+C para detener el servidor.
echo  ========================================
echo.

pushd "%BACKEND_DIR%"
node src/server.js
set EXIT_CODE=%errorlevel%
popd
if !EXIT_CODE! neq 0 (
  echo.
  echo  [ERROR] El servidor se detuvo con codigo !EXIT_CODE!
  pause
)
endlocal
