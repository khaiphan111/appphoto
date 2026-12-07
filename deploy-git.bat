@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================
echo   Photo Studio - Tu dong cap nhat len GitHub
echo ============================================

set /p MSG="Nhap ghi chu ban cap nhat (bo trong de dung ngay gio tu dong): "
if "%MSG%"=="" (
  for /f "tokens=1-3 delims=/ " %%a in ('date /t') do set D=%%a-%%b-%%c
  for /f "tokens=1-2 delims=: " %%a in ('time /t') do set T=%%a:%%b
  set MSG=Update Photo Studio (%D% %T%)
)

echo.
echo [1/3] Tang phien ban cache cho dien thoai (app\sw.js)...
node -e "const fs=require('fs');const p='app/sw.js';let s=fs.readFileSync(p,'utf8');s=s.replace(/photo-layout-studio-v\d+/, 'photo-layout-studio-v'+Date.now());fs.writeFileSync(p,s);"

echo [2/3] Luu cac thay doi vao Git...
git add .
git commit -m "%MSG%"

echo [3/3] Dang day len GitHub (origin main)...
git push -u origin main

if %ERRORLEVEL% EQU 0 (
  echo.
  echo ============================================
  echo   THANH CONG! Code moi da len GitHub!
  echo   Neu da bat GitHub Pages, web se tu cap nhat sau ~30 giay.
  echo ============================================
) else (
  echo.
  echo [LOI] Khong day duoc len GitHub. Hay kiem tra ket noi mang hoac dang nhap Git.
)
pause
