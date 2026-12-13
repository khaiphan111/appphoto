@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================
echo   Photo Studio - Tu dong day code len GitHub
echo ============================================

if exist ".git\rebase-merge" (
  echo [CANH BAO] Git dang bi ket o che do rebase.
  echo Hay chay "git rebase --continue" hoac "git rebase --abort" truoc!
  pause
  exit /b 1
)

set "MSG="
set /p MSG="Nhap ghi chu ban cap nhat (nhan Enter de tu dong ghi ngay gio): "
if "!MSG!"=="" (
  for /f "delims=" %%i in ('node -e "const d=new Date();const p=n=>String(n).padStart(2,'0');console.log(`Update Photo Studio (${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())})`);"') do set "MSG=%%i"
)

echo.
echo [1/4] Kiem tra thay doi & tang cache cho dien thoai (app\sw.js)...
if exist "app\sw.js" (
  node -e "const fs=require('fs');const p='app/sw.js';let s=fs.readFileSync(p,'utf8');s=s.replace(/photo-layout-studio-v\d+/, 'photo-layout-studio-v'+Date.now());fs.writeFileSync(p,s);"
)

echo [2/4] Dong goi thay doi vao Git...
git add -A
git diff --cached --quiet
if %ERRORLEVEL% NEQ 0 (
  git commit -m "!MSG!"
  if !ERRORLEVEL! NEQ 0 (
    echo [LOI] Khong the commit. Kiem tra lai trang thai Git.
    pause
    exit /b 1
  )
) else (
  echo (Khong co file thay doi moi — se day cac commit chua push)
)

echo [3/4] Dong bo nhanh main...
git branch -M main

echo [4/4] Dang day len GitHub (origin main)...
git -c http.sslbackend=openssl push -u origin main

if %ERRORLEVEL% EQU 0 (
  echo.
  echo ============================================
  echo   THANH CONG! Code moi da len GitHub!
  echo   GitHub: https://github.com/khaiphan111/appphoto
  echo   Render: https://appphoto-ohqn.onrender.com (tu cap nhat sau ~20s)
  echo ============================================
) else (
  echo.
  echo [LOI] Khong day duoc len GitHub. Hay kiem tra ket noi mang hoac dang nhap Git.
)
pause
