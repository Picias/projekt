@echo off
setlocal
cd /d "%~dp0" || exit /b 1
title SejmON - podglad lokalny
echo SejmON - http://127.0.0.1:3000
echo Zostaw to okno otwarte podczas korzystania z aplikacji.
echo Aby zatrzymac serwer, zamknij okno lub nacisnij Ctrl+C.
echo.
if not exist ".next\BUILD_ID" (
    call npm.cmd run build:webpack
    if errorlevel 1 goto failed
)
node.exe node_modules\next\dist\bin\next start --hostname 127.0.0.1 --port 3000
if not errorlevel 1 exit /b 0
:failed
echo.
echo Nie udalo sie uruchomic serwera. Jesli widzisz EADDRINUSE, port 3000 jest juz zajety.
pause
exit /b 1
