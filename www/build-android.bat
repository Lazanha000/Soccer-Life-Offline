@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js LTS is required.& exit /b 1)
where npm >nul 2>nul || (echo npm is required.& exit /b 1)
npm install
if errorlevel 1 exit /b 1
if not exist android\ (call npx cap add android)
if errorlevel 1 exit /b 1
call npx cap sync android
if errorlevel 1 exit /b 1
python apply-offline-android.py
if errorlevel 1 exit /b 1
cd android
call gradlew.bat --no-daemon assembleDebug
if errorlevel 1 exit /b 1
echo.
echo APK: android\app\build\outputs\apk\debug\app-debug.apk
