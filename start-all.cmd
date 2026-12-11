@echo off
setlocal
title Espace Evenement - demarrage

cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo ERREUR : Python n'est pas installe ou n'est pas dans le PATH.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo ERREUR : npm n'est pas installe ou n'est pas dans le PATH.
  pause
  exit /b 1
)

if not exist "web\node_modules" (
  echo ERREUR : les dependances web sont absentes.
  echo Lancez d'abord : cd web ^&^& npm install
  pause
  exit /b 1
)

echo Ouverture de l'API sur http://127.0.0.1:8000 ...
start "Espace API" /d "%~dp0backend" cmd /k "python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"

echo Ouverture de l'interface sur http://127.0.0.1:5173 ...
start "Espace Web" /d "%~dp0web" cmd /k "npm run dev"

echo Attente du demarrage des deux serveurs...
timeout /t 5 /nobreak >nul
start "" "http://127.0.0.1:5173"

echo.
echo   API       : http://127.0.0.1:8000/docs
echo   Interface : http://127.0.0.1:5173
echo.
echo Fermez les deux fenetres pour arreter l'application.
echo.
pause
