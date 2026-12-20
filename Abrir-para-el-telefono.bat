@echo off
cd /d "%~dp0"
echo Primer banco
echo En esta computadora: http://localhost:4173
echo En el telefono, misma Wi-Fi: cambia localhost por la IP de esta computadora.
echo Para salir: Ctrl+C
py -m http.server 4173
if errorlevel 1 python -m http.server 4173
