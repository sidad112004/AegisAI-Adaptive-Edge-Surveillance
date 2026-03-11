# AegisAI — Adaptive Edge Surveillance 🛡️

AegisAI is an AI-powered Suspicious Activity Detection System designed to monitor video feeds and analyze them for anomalous behavior. 

This full-stack application uses a Deep Learning model to process video sequences (16 frames at a time) and leverages an asynchronous backend to handle real-time inference. Detected suspicious clips are sent to a review queue for further human analysis and model curation.

## 🚀 Features
- **Real-time Video Analysis**: Uses OpenCV and TensorFlow to perform inference on video sequences asynchronously.
- **Suspicious Activity Detection**: Identifies anomalies via deep learning and logs events automatically (`suspicious_log.csv`, `email_log.csv`).
- **Modern Dashboard**: A fast, responsive frontend built with React, Vite, and Tailwind CSS.
- **Review Queue**: All non-normal detected clips are curated into a queue for human review.
- **Dark/Light Theme Toggle**: Full support for themed environments.
- **Server-Sent Events (SSE)**: Real-time communication between the FastAPI backend and React frontend.

## 🛠️ Tech Stack
### **Frontend**
- **Framework:** React 19 + Vite
- **Styling:** Tailwind CSS + Framer Motion
- **Icons & Charts:** Lucide React, Recharts
- **Routing:** React Router DOM

### **Backend**
- **Framework:** FastAPI + Python (3.9 - 3.11)
- **Machine Learning:** TensorFlow (< 2.16), scikit-learn, OpenCV
- **Data Handling:** Pandas, NumPy, h5py
- **Server:** Uvicorn

## 📂 Project Structure
```text
project/
├── backend/                  # FastAPI & Machine Learning Backend
│   ├── api/                  # API routers
│   ├── core/                 # Core configuration and shared logic
│   ├── dataset/              # Training/Validation data
│   ├── detected_events/      # Cropped clips of suspicious activity
│   ├── model/ & models/      # Saved ML/DL model weights
│   ├── services/             # Application business logic
│   ├── app.py                # Main FastAPI entry point
│   ├── train.py              # Script for training the AI model
│   └── requirements.txt      # Python dependencies
├── frontend/                 # React Dashboard
│   ├── src/                  # React components, pages, hooks, utils
│   ├── public/               # Static assets
│   ├── package.json          # Node dependencies
│   ├── tailwind.config.js    # Tailwind setup
│   └── vite.config.js        # Vite configuration
├── start.sh                  # Bootstrap script
└── .gitignore                # Git ignore configuration
```

## 🏁 Getting Started
### Prerequisites
- **Node.js**: `v18+` recommended
- **Python**: `3.9`, `3.10`, or `3.11` (TensorFlow compatibility)

### Running the Application

For a quick start, use the provided bash script to launch both the frontend and backend servers concurrently.

```bash
# Make the script executable
chmod +x start.sh

# Run the project
./start.sh
```

The script will automatically set up Python virtual environments, install dependencies, and start:
- **Backend API:** `http://localhost:5001`
- **Frontend Dashboard:** `http://localhost:5173`

*(Press `Ctrl+C` to cleanly stop both servers).*

## 🧠 Model Training
If you wish to retrain the sequence-based detection model on a custom dataset, you can utilize the `train.py` script located in the `backend/` directory. Be sure to organize your videos within the `backend/dataset/` folder beforehand.

```bash
cd backend
source venv/bin/activate
python train.py
```

## 📝 License
This project is open-source and available under the MIT License.
