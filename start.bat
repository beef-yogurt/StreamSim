@echo off
setlocal
title StreamSim
cd /d "%~dp0"
echo.
echo   StreamSim - your own audience
echo.

if exist "server.js" goto unzipped
echo   StreamSim is still inside the zip file.
echo   Right-click the zip, choose Extract All, then run start.bat from the new folder.
echo.
pause
exit /b 1

:unzipped
rem Use the Node.js on this PC if it is new enough, or else a private copy
set "NODE=node"
node -e "process.exit(parseInt(process.versions.node)>=18?0:1)" >nul 2>nul && goto run
set "NODE=tools\node\node.exe"
if exist "%NODE%" goto run
echo   First start: getting Node.js, about 30 MB...
if not exist tools mkdir tools
"%SystemRoot%\System32\curl.exe" -fL --retry 3 -o tools\node.zip https://nodejs.org/dist/v22.14.0/node-v22.14.0-win-x64.zip
if errorlevel 1 goto nonode
"%SystemRoot%\System32\tar.exe" -xf tools\node.zip -C tools
if errorlevel 1 goto nonode
move /y tools\node-v22.14.0-win-x64 tools\node >nul
del tools\node.zip
if exist "%NODE%" goto run

:nonode
echo.
echo   Could not download Node.js. Check your internet connection and try again,
echo   or install it from https://nodejs.org and run start.bat again.
echo.
pause
exit /b 1

:run
echo   Your browser will open in a moment. Keep this window open while you stream.
echo   Close it to stop StreamSim.
echo.
set "STREAMSIM_OPEN=1"
rem One line on purpose: an update may replace this file while StreamSim runs
"%NODE%" server.js & echo. & echo   StreamSim has stopped. & pause & exit /b
