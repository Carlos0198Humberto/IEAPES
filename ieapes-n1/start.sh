#!/usr/bin/env bash
set -e

echo "=== IEAPES N1 — Bootstrap ==="

echo ">>> [1/3] Instalando dependencias backend..."
npm install --prefix backend --ignore-scripts

echo ">>> [2/3] Instalando y construyendo frontend..."
npm install --prefix frontend
cd frontend && npx vite build && cd ..

echo ">>> [3/3] Iniciando servidor..."
exec node backend/src/server.js
