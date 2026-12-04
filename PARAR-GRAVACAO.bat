@echo off
setlocal
title Process Recorder - Parar gravacao
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 ou superior nao foi encontrado.
  pause
  exit /b 1
)
if not exist "node_modules\playwright\package.json" (
  echo Dependencias ainda nao foram preparadas. Execute INICIAR.bat primeiro.
  pause
  exit /b 1
)
node src\cli\stop.js
pause
