@echo off
:: DeepSeek Trader AI Build Script
:: بناء تطبيق DeepSeek Trader AI

chcp 65001 >nul
setlocal enabledelayedexpansion

echo ================================
echo DeepSeek Trader AI - البناء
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

:: Build the Electron application
echo جاري بناء تطبيق DeepSeek Trader AI...
echo.
call npm run dist
if %errorlevel% neq 0 (
    echo.
    echo خطأ: فشل بناء التطبيق
    echo.
    pause
    exit /b 1
)

echo.
echo ================================
echo تم بناء تطبيق DeepSeek Trader AI بنجاح!
echo ================================
echo.
echo سيتم فتح مجلد التوزيع تلقائياً...
echo.
start "" "dist"
pause