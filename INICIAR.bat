@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 ou superior nao foi encontrado.
  echo Instale Node.js e execute novamente.
  pause
  exit /b 1
)
if not exist "node_modules\playwright\package.json" (
  echo Primeira execucao: instalando os componentes necessarios...
  call npm install
  if errorlevel 1 (
    echo Nao foi possivel instalar as dependencias.
    pause
    exit /b 1
  )
  call npx playwright install chromium
  if errorlevel 1 (
    echo Nao foi possivel preparar o navegador.
    pause
    exit /b 1
  )
)
node src\index.js
if errorlevel 1 pause
