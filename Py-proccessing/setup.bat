@echo off
echo ============================================
echo  AI Classroom Processing Server - Setup
echo ============================================
echo.

REM Check if Python is available
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    echo Please install Python 3.10+ from https://python.org
    pause
    exit /b 1
)

REM Create virtual environment
if not exist "venv" (
    echo [1/4] Creating virtual environment...
    python -m venv venv
    echo       Done.
) else (
    echo [1/4] Virtual environment already exists.
)

REM Activate virtual environment
echo [2/4] Activating virtual environment...
call venv\Scripts\activate.bat

REM Install dependencies
echo [3/4] Installing dependencies (this may take a while)...
pip install --upgrade pip
pip install -r requirements.txt

REM Pre-download EasyOCR models
echo [4/4] Pre-downloading EasyOCR models...
python -c "import easyocr; easyocr.Reader(['en'], gpu=False, verbose=False); print('EasyOCR models ready')"

echo.
echo ============================================
echo  Setup Complete!
echo ============================================
echo.
echo To start the server, run:
echo   start.bat
echo.
echo Or manually:
echo   venv\Scripts\activate.bat
echo   python server.py
echo.
pause
