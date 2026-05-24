@echo off
echo Starting AI Classroom Processing Server...
echo.

REM Activate virtual environment
call venv\Scripts\activate.bat

REM Set environment variables for encoding
set PYTHONIOENCODING=utf-8
set PYTHONUNBUFFERED=1

REM Start the server
python app.py

pause
