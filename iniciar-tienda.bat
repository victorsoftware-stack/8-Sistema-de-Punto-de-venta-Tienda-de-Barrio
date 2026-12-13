@echo off
title La Tiendita POS - Servidor Local
cd /d "%~dp0"

echo ==================================================
echo   LA TIENDITA POS - Iniciando aplicacion local...
echo ==================================================
echo.

if not exist ".next" (
  echo Compilando aplicacion por primera vez...
  call npm run build
)

echo Abriendo navegador en http://localhost:3000 ...
start "" "http://localhost:3000"

call npm run start -- -p 3000
pause
