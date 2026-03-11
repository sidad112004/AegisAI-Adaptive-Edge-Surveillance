import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from dotenv import load_dotenv
load_dotenv()

# Pre-load initialization side effects
# Importing model_service will load the model cleanly during startup
import services.model_service

from api.routes import video, logs, dashboard, hitl

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Suspicious Activity Detection Backend is running! Please access the frontend at http://localhost:5173"}

# Include Routers
app.include_router(video.router)
app.include_router(logs.router)
app.include_router(dashboard.router)
app.include_router(hitl.router)

# Mount static files
os.makedirs("detected_events", exist_ok=True)
app.mount("/detected_events", StaticFiles(directory="detected_events"), name="detected_events")

os.makedirs("dataset/Review_Clips", exist_ok=True)
app.mount("/review_clips_static", StaticFiles(directory="dataset/Review_Clips"), name="review_clips_static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=5001, reload=False)