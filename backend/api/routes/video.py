import os
import uuid
import json
import asyncio
import tempfile
from fastapi import APIRouter, UploadFile, File
from fastapi.responses import JSONResponse, StreamingResponse

from core.state import active_streams, camera_status
from services.video_service import process_and_stream_video, process_and_stream_camera

router = APIRouter()

@router.post("/upload")
async def upload_video(file: UploadFile = File(...)):
    os.makedirs("detected_events", exist_ok=True)

    vid_id = str(uuid.uuid4())
    
    # Store securely in a system temp file that will be deleted after use
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".mp4")
    file_path = temp_file.name

    with open(file_path, "wb") as buffer:
        buffer.write(await file.read())

    active_streams[vid_id] = {
        "path": file_path,
        "event_queue": asyncio.Queue(),
        "is_finished": False
    }

    return JSONResponse(content={"vid_id": vid_id, "message": "Video uploaded successfully. Ready for stream."})

@router.get("/stream_video/{vid_id}")
async def video_feed(vid_id: str):
    if vid_id not in active_streams:
        return JSONResponse(status_code=404, content={"error": "Video stream not found"})

    return StreamingResponse(
        process_and_stream_video(vid_id),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@router.get("/stream_camera/{camera_id}")
async def stream_camera(camera_id: int):
    """Streams live video directly from the system's webcam."""
    camera_status[str(camera_id)] = True
    return StreamingResponse(
        process_and_stream_camera(camera_id),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@router.post("/stop_camera/{camera_id}")
async def stop_camera(camera_id: int):
    """Stops the live stream feed and releases resources."""
    camera_status[str(camera_id)] = False
    return JSONResponse(content={"message": "Stopping"})

@router.get("/stream_results/{vid_id}")
async def stream_results(vid_id: str):
    """Server-Sent Events endpoint — pushes suspicious-activity alerts to the frontend."""
    if vid_id not in active_streams:
        return JSONResponse(status_code=404, content={"error": "Video stream not found"})

    async def event_generator():
        stream_data = active_streams[vid_id]
        queue       = stream_data["event_queue"]

        while True:
            try:
                event = await asyncio.wait_for(queue.get(), timeout=5.0)

                if event["type"] == "finish":
                    yield f"data: {json.dumps({'status': 'finished'})}\n\n"
                    break

                if event["type"] == "error":
                    yield f"data: {json.dumps({'error': event['message']})}\n\n"
                    break

                if event["type"] == "suspicious":
                    yield f"data: {json.dumps({'event': event['data']})}\n\n"

            except asyncio.TimeoutError:
                yield ": keepalive\n\n"   # prevent connection from dropping

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control":     "no-cache",
            "X-Accel-Buffering": "no",
            "Connection":        "keep-alive",
        }
    )
