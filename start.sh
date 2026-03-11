#!/bin/bash

echo "======================================================="
echo "   🚀 Starting Suspicious Activity Detection System   "
echo "======================================================="

# Cleanup function to kill processes on exit
cleanup() {
    echo "Stopping servers..."
    trap - SIGINT SIGTERM # Remove trap to prevent infinite recursion
    kill 0
    exit
}
trap cleanup SIGINT SIGTERM

echo "🧹 Cleaning up any old stuck processes..."
kill -9 $(lsof -t -i:5001) 2>/dev/null || true
kill -9 $(lsof -t -i:5173) 2>/dev/null || true

echo "[1/2] 📦 Starting Backend Server..."
cd backend
if [ ! -d "venv" ]; then
    echo "Creating virtual environment for backend..."
    if command -v python3.10 &> /dev/null; then
        PYTHON_CMD="python3.10"
    elif command -v python3.11 &> /dev/null; then
        PYTHON_CMD="python3.11"
    elif command -v python3.9 &> /dev/null; then
        PYTHON_CMD="python3.9"
    else
        echo "WARNING: Could not find Python 3.9-3.11. Tensorflow may fail on newer Python versions."
        PYTHON_CMD="python3"
    fi
    $PYTHON_CMD -m venv venv
fi
source venv/bin/activate
pip install -r requirements.txt
# Start uvicorn in the background
uvicorn app:app --host 0.0.0.0 --port 5001 &
BACKEND_PID=$!
cd ..

echo "[2/2] 💻 Starting Frontend Server..."
cd frontend

# If package.json doesn't exist, we must re-init the react app
if [ ! -f "package.json" ]; then
    echo "Missing package.json, recreating standard React Vite App..."
    cd ..
    rm -rf frontend
    npx -y create-vite@latest frontend --template react
    cd frontend
fi

if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
    npm install lucide-react
fi

# Start Vite React server in the background
npm run dev -- --host &
FRONTEND_PID=$!
cd ..

echo "======================================================="
echo " ✅ All Systems Operational!"
echo " ➡️  Frontend Dashboard: http://localhost:5173"
echo " ➡️  Backend API: http://localhost:5001"
echo "======================================================="
echo "Press Ctrl+C to stop both servers gracefully."

wait
