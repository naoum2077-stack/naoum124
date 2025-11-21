@echo off
:: DeepSeek Trader AI Installation Script
:: تثبيت تطبيق DeepSeek Trader AI

chcp 65001 >nul
setlocal enabledelayedexpansion

echo ================================
echo DeepSeek Trader AI - التثبيت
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

echo تم العثور على Node.js بنجاح
echo.

:: Install dependencies
echo جاري تثبيت الحزم المطلوبة...
echo.
call npm install
if %errorlevel% neq 0 (
    echo.
    echo خطأ: فشل تثبيت الحزم المطلوبة
    echo.
    pause
    exit /b 1
)

echo.
echo ================================
echo تم تثبيت DeepSeek Trader AI بنجاح!
echo ================================
echo.
echo لتشغيل التطبيق، استخدم ملف start.bat
echo.
pause