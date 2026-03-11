import os
import uuid
import datetime
import shutil
import pandas as pd
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from core.config import format_timestamp
from services.model_service import class_names

router = APIRouter()


class FeedbackRequest(BaseModel):
    clip_name: str
    is_suspicious: bool
    category: Optional[str] = None


@router.get("/review_clips")
async def get_review_clips():
    review_dir = "dataset/Review_Clips"
    os.makedirs(review_dir, exist_ok=True)
    clips = [f for f in os.listdir(review_dir)
             if f.lower().endswith((".webm", ".mp4", ".avi"))]
    clips.sort(key=lambda x: os.path.getmtime(os.path.join(review_dir, x)), reverse=True)
    return JSONResponse(content={"clips": clips})


@router.get("/categories")
async def get_categories():
    filtered = sorted([c for c in class_names
                       if c not in {".config", ".ipynb_checkpoints", "sample_data"}])
    return JSONResponse(content={"categories": filtered})


@router.get("/dataset_stats")
async def get_dataset_stats():
    train_dir = "dataset/Train"
    total_samples = 0
    if os.path.exists(train_dir):
        for root, dirs, files in os.walk(train_dir):
            total_samples += sum(
                1 for f in files
                if f.lower().endswith(('.mp4', '.avi', '.webm', '.mkv', '.mov'))
            )

    filtered = sorted([c for c in class_names
                       if c not in {".config", ".ipynb_checkpoints", "sample_data"}])
    return JSONResponse(content={
        "categories": filtered,
        "totalSamples": total_samples,
        "classes": len(filtered),
    })


@router.post("/submit_feedback")
async def submit_feedback(feedback: FeedbackRequest):
    """
    HITL feedback: copy the full video clip to dataset/Train/<ClassName>/
    so the temporal model can extract 16-frame sequences for training.
    """
    review_dir = "dataset/Review_Clips"
    clip_path = os.path.join(review_dir, feedback.clip_name)

    if not os.path.exists(clip_path):
        return JSONResponse(status_code=404, content={"message": "Clip not found"})

    if not feedback.is_suspicious:
        # False Positive → add to NormalVideos for training, then remove from review
        normal_dir = os.path.join("dataset", "Train", "NormalVideos")
        os.makedirs(normal_dir, exist_ok=True)
        clip_id = str(uuid.uuid4())[:8]
        ext = os.path.splitext(feedback.clip_name)[1] or ".mp4"
        dest = os.path.join(normal_dir, f"normal_{clip_id}{ext}")
        shutil.copy2(clip_path, dest)
        os.remove(clip_path)
        return {"message": "Clip labeled as NormalVideos and added to training set."}

    if not feedback.category:
        return JSONResponse(status_code=400,
                            content={"message": "Category required when marking as suspicious."})

    # ── Copy full video clip to training directory ────────────────────────
    target_dir = os.path.join("dataset", "Train", feedback.category)
    os.makedirs(target_dir, exist_ok=True)

    clip_id = str(uuid.uuid4())[:8]
    ext = os.path.splitext(feedback.clip_name)[1] or ".mp4"
    train_clip_path = os.path.join(target_dir, f"{feedback.category}_{clip_id}{ext}")
    shutil.copy2(clip_path, train_clip_path)

    # Move original to detected_events for History Log
    final_clip_path = os.path.join("detected_events", feedback.clip_name)
    shutil.move(clip_path, final_clip_path)

    # Log the confirmed event
    timestamp_now = format_timestamp(int(datetime.datetime.now().timestamp()))
    log_df = pd.DataFrame([{
        "Timestamp": timestamp_now,
        "Activity": f"{feedback.category} (HITL Verified)",
        "Confidence": 100.0,
        "ClipPath": final_clip_path.replace("\\", "/"),
    }])
    log_file = "suspicious_log.csv"
    if not os.path.exists(log_file):
        log_df.to_csv(log_file, index=False)
    else:
        log_df.to_csv(log_file, mode="a", header=False, index=False)

    return {"message": f"Video clip saved to training set ({feedback.category}) and event logged."}


@router.post("/upload_manual_clip")
async def upload_manual_clip(file: UploadFile = File(...), category: str = Form(...)):
    """Save an uploaded video clip directly to the training directory."""
    target_dir = os.path.join("dataset", "Train", category)
    os.makedirs(target_dir, exist_ok=True)

    clip_id = str(uuid.uuid4())[:8]
    ext = os.path.splitext(file.filename)[1] if file.filename else ".mp4"
    dest = os.path.join(target_dir, f"manual_{clip_id}{ext}")

    try:
        with open(dest, "wb") as buffer:
            buffer.write(await file.read())
        return {"message": f"Video clip saved to training set for '{category}'."}
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})
