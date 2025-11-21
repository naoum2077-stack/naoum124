@echo off
:: DeepSeek Trader AI Start Script
:: تشغيل تطبيق DeepSeek Trader AI

chcp 65001 >nul
setlocal enabledelayedexpansion

echo ================================
echo DeepSeek Trader AI - التشغيل
echo ================================
echo.

:: Check if Node.js is installed
echo جاري التحقق من تثبيت Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo خطأ: Node.js غير مثبت على هذا الجهاز
    echo يرجى تثبيت Node.js من https://nodejs.org قبل تشغيل هذا البرنامج
    echo.
    pause
    exit /b 1
)

:: Check if node_modules exists
if not exist "node_modules" (
    echo.
    echo تحذير: لم يتم العثور على مجلد node_modules
    echo يرجى تشغيل install.bat أولاً لتثبيت الحزم المطلوبة
    echo.
    pause
    exit /b 1
)

:: Start the server
echo جاري تشغيل خادم DeepSeek Trader AI...
echo.
echo سيتم فتح التطبيق في المتصفح تلقائياً خلال بضع ثوانٍ...
echo.
echo عنوان التطبيق: http://localhost:3000
echo.
echo لإيقاف التطبيق، اضغط على Ctrl+C في هذه النافذة
echo.

:: Open browser and start server
start "" http://localhost:3000
node server.js

if %errorlevel% neq 0 (
    echo.
    echo خطأ: فشل تشغيل الخادم
    echo.
    pause
    exit /b 1
)