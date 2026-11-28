@echo off
chcp 65001 >nul
echo Đang mở dự án Android Nghe Phật (com.taptester.nghephat) trong Android Studio...
if exist "C:\Program Files\Android\Android Studio\bin\studio64.exe" (
    start "" "C:\Program Files\Android\Android Studio\bin\studio64.exe" "D:\nghephat-app\android"
) else if exist "%LOCALAPPDATA%\Programs\Android Studio\bin\studio64.exe" (
    start "" "%LOCALAPPDATA%\Programs\Android Studio\bin\studio64.exe" "D:\nghephat-app\android"
) else (
    echo Không tìm thấy đường dẫn mặc định của studio64.exe, đang mở thư mục android để bạn chọn Open trong Android Studio:
    explorer.exe "D:\nghephat-app\android"
)
