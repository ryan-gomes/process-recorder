@echo off
setlocal
cd /d "%~dp0"
title Process Recorder - Controle da gravacao

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 ou superior nao foi encontrado.
  echo Instale Node.js e execute novamente.
  pause
  exit /b 1
)
if not exist "node_modules\@modelcontextprotocol\client\package.json" (
  echo Primeira execucao: instalando os componentes necessarios...
  call npm install
  if errorlevel 1 (
    echo Nao foi possivel instalar as dependencias.
    pause
    exit /b 1
  )
)
echo.
echo Antes da primeira conexao, autorize o remote debugging em:
echo chrome://inspect/#remote-debugging
echo O Process Recorder nao inicia nem fecha o Chrome habitual.
node src\index.js
echo.
echo O Process Recorder foi encerrado. Esta janela permanecera aberta para consulta.
pause
