@echo off
echo Setting up College Leave Management System...
echo.

echo Installing backend dependencies...
cd backend
npm install
if errorlevel 1 (
    echo Failed to install backend dependencies
    pause
    exit /b 1
)

echo Creating uploads directory...
if not exist uploads mkdir uploads

echo.
echo Installing frontend dependencies...
cd ../frontend
npm install
if errorlevel 1 (
    echo Failed to install frontend dependencies
    pause
    exit /b 1
)

echo.
echo Setup completed successfully!
echo.
echo To start the application:
echo 1. Open two terminal windows
echo 2. In terminal 1: cd backend && npm start
echo 3. In terminal 2: cd frontend && npm start
echo.
echo Backend will run on http://localhost:5000
echo Frontend will run on http://localhost:3000
echo.
pause
