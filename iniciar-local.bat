@echo off
chcp 65001 >nul
title DoaFácil - iniciar localmente
cd /d "%~dp0"
echo.
echo  ==============================================
echo    DoaFácil - iniciando banco, API e site
echo  ==============================================
echo.

where node >nul 2>nul || (
  echo [ERRO] Node.js nao encontrado. Instale a versao 20 ou mais nova em https://nodejs.org
  pause & exit /b 1
)
for /f "tokens=1 delims=v." %%a in ('node -v') do set NODEMAJOR=%%a
if %NODEMAJOR% LSS 20 (
  echo [ERRO] Node.js 20 ou mais novo e necessario. Versao atual:
  node -v
  pause & exit /b 1
)
echo [ok] Node.js
node -v

rem ---------- API ----------
cd app\backend
if not exist .env copy .env.example .env >nul
if not exist node_modules (
  echo.
  echo [1/5] Instalando dependencias da API ^(primeira vez, pode levar alguns minutos^)...
  call npm install --no-audit --no-fund || (echo [ERRO] npm install da API falhou & pause & exit /b 1)
)

echo.
echo [2/5] Subindo o banco PostgreSQL 16 embutido...
start "DoaFacil - banco (deixe aberto)" cmd /k npm run banco
set TENTATIVAS=0
:esperaBanco
set /a TENTATIVAS+=1
node -e "require('net').connect(5432,'127.0.0.1').on('connect',()=>process.exit(0)).on('error',()=>process.exit(1))" && goto bancoOk
if %TENTATIVAS% GEQ 90 (echo [ERRO] O banco nao subiu. Veja a janela "DoaFacil - banco". & pause & exit /b 1)
timeout /t 2 /nobreak >nul
goto esperaBanco
:bancoOk
echo [ok] Banco no ar em localhost:5432

echo.
echo [3/5] Aplicando as migrations e os dados de exemplo...
call npx prisma migrate deploy || (echo [ERRO] migrations falharam & pause & exit /b 1)
if not exist .pgdata\seed-ok (
  call npm run seed && echo ok> .pgdata\seed-ok
)

echo.
echo [4/5] Subindo a API em http://localhost:8080 ...
start "DoaFacil - API (deixe aberto)" cmd /k npm run dev

rem ---------- Site / PWA ----------
cd ..\frontend
if not exist node_modules (
  echo.
  echo Instalando dependencias do site ^(primeira vez^)...
  call npm install --no-audit --no-fund || (echo [ERRO] npm install do site falhou & pause & exit /b 1)
)
echo.
echo [5/5] Subindo o site em http://localhost:5173 ...
start "DoaFacil - site (deixe aberto)" cmd /k npm run dev

set TENTATIVAS=0
:esperaSite
set /a TENTATIVAS+=1
node -e "require('net').connect(5173,'127.0.0.1').on('connect',()=>process.exit(0)).on('error',()=>process.exit(1))" && goto siteOk
if %TENTATIVAS% GEQ 60 goto siteOk
timeout /t 2 /nobreak >nul
goto esperaSite
:siteOk
start "" http://localhost:5173

echo.
echo  ==============================================
echo    Pronto!
echo    Site ......... http://localhost:5173
echo    API (docs) ... http://localhost:8080/api/docs
echo    Logins de teste (senha doafacil123):
echo      doador@doafacil.app  /  banco@doafacil.app
echo    Para parar: feche as 3 janelas "DoaFacil".
echo  ==============================================
echo.
pause
