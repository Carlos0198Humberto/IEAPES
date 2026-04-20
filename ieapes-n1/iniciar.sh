#!/bin/bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND="$SCRIPT_DIR/backend"
FRONTEND="$SCRIPT_DIR/frontend"

echo ""
echo " ========================================"
echo "  IEAPES N1 - Sistema de Gestion v2.0"
echo "  Iglesia Apostoles y Profetas"
echo " ========================================"
echo ""

if ! command -v node &>/dev/null; then
  echo " [ERROR] Node.js no encontrado. Instala desde https://nodejs.org (LTS)."
  exit 1
fi

echo " [OK] Node.js $(node --version)"

# Crear backend/.env si no existe
if [ ! -f "$BACKEND/.env" ]; then
  echo " [..] Generando $BACKEND/.env con JWT_SECRET aleatorio..."
  SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
  cat > "$BACKEND/.env" <<EOF
JWT_SECRET=$SECRET
PORT=3002
NODE_ENV=development
CORS_ORIGINS=http://localhost:5173,http://localhost:4173,http://localhost:3002
JWT_EXPIRES_IN=12h
SEED_DATA=true
LOG_LEVEL=info
EOF
  echo " [OK] backend/.env creado"
else
  echo " [OK] backend/.env ya existe"
fi

# Instalar backend si faltan deps (node-sqlite3-wasm = sin compilacion nativa)
if [ ! -d "$BACKEND/node_modules/node-sqlite3-wasm" ]; then
  echo " [..] Instalando dependencias del backend (1-2 min)..."
  (cd "$BACKEND" && npm install) || { echo " [ERROR] Fallo npm install backend"; exit 1; }
fi

# Construir frontend si no hay dist
if [ ! -f "$FRONTEND/dist/index.html" ]; then
  echo " [..] Instalando y compilando frontend..."
  (cd "$FRONTEND" && npm install && npm run build) || { echo " [ERROR] Fallo build frontend"; exit 1; }
fi

echo ""
echo " ========================================"
echo "  SERVIDOR LISTO"
echo " ========================================"
echo ""
echo "  http://localhost:3002"
echo ""
echo "  Cuentas iniciales (CAMBIA las contrasenas):"
echo "    pastor / CambiarEsto!123"
echo "    copastor / CambiarEsto!123"
echo "    secretario / CambiarEsto!123"
echo "    tesorero / CambiarEsto!123"
echo "    pedroIEAPES / CambiarEsto!123"
echo ""
echo "  Ctrl+C para detener."
echo " ========================================"
echo ""

cd "$BACKEND"
exec node src/server.js
