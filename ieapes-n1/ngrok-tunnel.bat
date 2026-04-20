@echo off
chcp 65001 > nul 2>&1

echo.
echo  ====================================
echo  IEAPES N1 - Tunel para Android
echo  ====================================
echo.
echo  Este script crea un enlace publico de internet
echo  para que puedas probar la app en tu Android
echo  desde cualquier lugar.
echo.

where ngrok >nul 2>nul
if %errorlevel% neq 0 (
  echo  PASO 1: Descarga ngrok desde:
  echo    https://ngrok.com/download
  echo.
  echo  PASO 2: Extrae ngrok.exe en esta carpeta
  echo.
  echo  PASO 3: Crea cuenta gratuita en https://ngrok.com
  echo    y corre este comando con tu token:
  echo    ngrok config add-authtoken TU_TOKEN_AQUI
  echo.
  echo  PASO 4: Vuelve a ejecutar este archivo
  echo.
  pause
  exit /b 1
)

echo  IMPORTANTE: Asegurate de que el servidor este corriendo
echo  (doble click en iniciar.bat en otra ventana)
echo.
echo  Creando tunel publico en puerto 3002...
echo  Copia el enlace "Forwarding https://..." y abrelo en Android
echo.
ngrok http 3002
pause
