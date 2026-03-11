"""
Video Service — processes camera / uploaded‑video streams using the
temporal‑sequence inference engine.

Each stream creates its own ``TemporalInferenceEngine`` instance.
Frames are accumulated in a 16‑frame rolling buffer; inference runs
only once per full sequence.  Alerts fire when the engine reports a
sustained high‑confidence anomaly.
"""

import os
import cv2
import asyncio
import numpy as np
import uuid
import shutil
import subprocess
import pandas as pd
from collections import deque
import time

from core.state import active_streams, camera_status
from core.config import (
    format_timestamp,
    CONFIDENCE_THRESHOLD,
    FRAME_SKIP,
    PRE_EVENT_SECONDS,
    POST_EVENT_SECONDS,
)
from services.model_service import class_names
from services.inference_service import TemporalInferenceEngine
from email_service import send_alert_email


# ═════════════════════════════════════════════════════════════════════════════
#  Live Camera Stream
# ═════════════════════════════════════════════════════════════════════════════

async def process_and_stream_camera(camera_id: int):
    """
    Connects to a local webcam, runs temporal‑sequence inference, overlays
    results on each frame, and yields MJPEG chunks for the browser.
    """
    vs = cv2.VideoCapture(camera_id)
    if not vs.isOpened():
        print(f"[VideoService] Failed to open camera {camera_id}")
        return

    fps = vs.get(cv2.CAP_PROP_FPS)
    if fps == 0 or np.isnan(fps):
        fps = 30

    width = int(vs.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(vs.get(cv2.CAP_PROP_FRAME_HEIGHT))

    engine = TemporalInferenceEngine()
    rolling_buffer = deque(maxlen=int(fps * PRE_EVENT_SECONDS))  # pre‑event buffer

    cooldown_frames = int(fps * 4)
    frames_since_last_alert = cooldown_frames + 1

    framecount = 0
    writing_clip = False
    clip_frames_written = 0
    clip_writer = None
    alert_context = None

    try:
        stream_start_time = time.time()
        while True:
            if not camera_status.get(str(camera_id), True):
                break

            grabbed, frame = vs.read()
            if not grabbed:
                break

            framecount += 1
            frames_since_last_alert += 1

            # ── Feed frame into temporal engine (every FRAME_SKIP frames) ─
            rolling_buffer.append(frame)
            if framecount % FRAME_SKIP == 0:
                engine.add_frame(frame)

            output_frame = frame.copy()

            # ── Predict when we have a full 16‑frame sequence ────────────
            if engine.is_ready():
                try:
                    activity_name, confidence, _probs = await engine.predict_async()
                    smoothed_class, smoothed_conf = engine.get_smoothed_prediction()
                except Exception as exc:
                    print(f"[VideoService] Prediction error: {exc}")
                    # yield the raw frame and continue
                    ret, buffer = cv2.imencode(".jpg", output_frame)
                    yield (b"--frame\r\n"
                           b"Content-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n")
                    await asyncio.sleep(0.01)
                    continue

                # Use smoothed prediction for display & alerting
                display_class = smoothed_class
                display_conf = smoothed_conf
                display_pct = round(display_conf * 100, 2)

                if display_conf > CONFIDENCE_THRESHOLD and display_class != "NormalVideos":
                    text_str = f"THREAT: {display_class} ({display_pct:.1f}%)"
                    color = (0, 0, 255)

                    cv2.rectangle(
                        output_frame,
                        (10, 10),
                        (output_frame.shape[1] - 10, output_frame.shape[0] - 10),
                        color, 4,
                    )
                    cv2.putText(output_frame, text_str, (30, 50),
                                cv2.FONT_HERSHEY_SIMPLEX, 1.0, color, 3)

                    # ── Fire alert on sustained anomaly ──────────────────
                    if (
                        engine.should_trigger_alert()
                        and frames_since_last_alert > cooldown_frames
                    ):
                        elapsed = time.time() - stream_start_time
                        eff_fps = float(framecount) / elapsed if elapsed > 0 else 10.0
                        eff_fps = min(max(5.0, eff_fps), fps)
                        seconds = framecount // int(eff_fps)
                        timestamp = format_timestamp(seconds)
                        frames_since_last_alert = 0
                        engine.reset_alert_counter()

                        clip_id = str(uuid.uuid4())[:8]
                        clip_filename = f"detected_events/Camera_{display_class}_{clip_id}.mp4"
                        os.makedirs("detected_events", exist_ok=True)
                        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
                        fh, fw = frame.shape[:2]
                        clip_writer = cv2.VideoWriter(clip_filename, fourcc, eff_fps, (fw, fh))

                        alert_context = {
                            "confidence": display_pct,
                            "filename": clip_filename,
                            "target_frames": int(eff_fps * POST_EVENT_SECONDS),
                        }

                        # Write pre‑event buffer
                        pre_count = int(eff_fps * PRE_EVENT_SECONDS)
                        for past_frame in list(rolling_buffer)[-pre_count:]:
                            clip_writer.write(past_frame)
                        clip_frames_written = 0
                        writing_clip = True

                        # CSV log
                        log_df = pd.DataFrame([{
                            "Timestamp": timestamp,
                            "Activity": display_class,
                            "Confidence": display_pct,
                            "ClipPath": clip_filename,
                        }])
                        log_file = "suspicious_log.csv"
                        if not os.path.exists(log_file):
                            log_df.to_csv(log_file, index=False)
                        else:
                            log_df.to_csv(log_file, mode="a", header=False, index=False)

                else:
                    cv2.putText(output_frame, "Monitoring...", (30, 50),
                                cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 255, 0), 2)
            else:
                # Buffer filling up — show "Initializing..."
                buf_len = len(engine.frame_buffer)
                cv2.putText(output_frame,
                            f"Buffering... ({buf_len}/16)",
                            (30, 50), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 165, 0), 2)

            # ── Write clip frames ────────────────────────────────────────
            if writing_clip:
                if clip_frames_written < alert_context.get("target_frames", int(fps * POST_EVENT_SECONDS)):
                    if clip_writer:
                        clip_writer.write(frame)
                    clip_frames_written += 1
                else:
                    if clip_writer:
                        clip_writer.release()
                    clip_writer = None
                    writing_clip = False

                    _dispatch_post_clip_actions(alert_context)
                    alert_context = None

            # ── Encode & yield MJPEG chunk ───────────────────────────────
            ret, buffer = cv2.imencode(".jpg", output_frame)
            yield (b"--frame\r\n"
                   b"Content-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n")

            await asyncio.sleep(0.01)

    finally:
        if clip_writer is not None:
            clip_writer.release()
        if writing_clip and alert_context and alert_context.get("filename"):
            _dispatch_post_clip_actions(alert_context)
        vs.release()


# ═════════════════════════════════════════════════════════════════════════════
#  Uploaded‑Video Stream
# ═════════════════════════════════════════════════════════════════════════════

async def process_and_stream_video(vid_id: str):
    """
    Processes an uploaded video file, runs temporal‑sequence inference,
    pushes SSE events to the dashboard, and yields MJPEG frames.
    """
    stream_data = active_streams.get(vid_id)
    if not stream_data:
        return

    video_path = stream_data["path"]
    event_queue = stream_data["event_queue"]

    vs = cv2.VideoCapture(video_path)
    if not vs.isOpened():
        stream_data["is_finished"] = True
        await event_queue.put({"type": "error", "message": "Could not open video file."})
        return

    fps = vs.get(cv2.CAP_PROP_FPS)
    if fps == 0 or np.isnan(fps):
        fps = 30

    width = int(vs.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(vs.get(cv2.CAP_PROP_FRAME_HEIGHT))

    engine = TemporalInferenceEngine()
    rolling_buffer = deque(maxlen=int(fps * PRE_EVENT_SECONDS))

    cooldown_frames = int(fps * 4)
    frames_since_last_alert = cooldown_frames + 1

    framecount = 0
    writing_clip = False
    clip_frames_written = 0
    clip_writer = None
    clip_filename = None

    while True:
        grabbed, frame = vs.read()
        if not grabbed:
            break

        framecount += 1
        frames_since_last_alert += 1

        # ── Feed frame into temporal engine (every FRAME_SKIP frames) ────
        rolling_buffer.append(frame)
        if framecount % FRAME_SKIP == 0:
            engine.add_frame(frame)

        output_frame = frame.copy()

        # ── Predict when we have a full 16‑frame sequence ────────────────
        if engine.is_ready():
            try:
                activity_name, confidence, _probs = await engine.predict_async()
                smoothed_class, smoothed_conf = engine.get_smoothed_prediction()
            except Exception as exc:
                print(f"[VideoService] Prediction error: {exc}")
                ret, buffer = cv2.imencode(".jpg", output_frame)
                yield (b"--frame\r\n"
                       b"Content-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n")
                await asyncio.sleep(0.01)
                continue

            display_class = smoothed_class
            display_conf = smoothed_conf
            display_pct = round(display_conf * 100, 2)

            try:
                if display_conf > CONFIDENCE_THRESHOLD and display_class != "NormalVideos":
                    text = f"{display_class}: {display_pct:.2f}%"
                    color = (0, 0, 255)

                    cv2.putText(output_frame, text, (30, 50),
                                cv2.FONT_HERSHEY_SIMPLEX, 1.0, color, 3)

                    # ── Fire alert on sustained anomaly ──────────────────
                    if (
                        engine.should_trigger_alert()
                        and frames_since_last_alert > cooldown_frames
                    ):
                        seconds = framecount // fps
                        timestamp = format_timestamp(seconds)
                        frames_since_last_alert = 0
                        engine.reset_alert_counter()

                        event_data = {
                            "timestamp": timestamp,
                            "activity": display_class,
                            "confidence": display_pct,
                        }
                        await event_queue.put({"type": "suspicious", "data": event_data})

                        # ── Save clip ────────────────────────────────────
                        clip_id = str(uuid.uuid4())[:8]
                        clip_filename = f"detected_events/{display_class}_{clip_id}.mp4"
                        os.makedirs("detected_events", exist_ok=True)
                        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
                        clip_writer = cv2.VideoWriter(clip_filename, fourcc, fps, (width, height))

                        for past_frame in rolling_buffer:
                            clip_writer.write(past_frame)
                        clip_frames_written = len(rolling_buffer)
                        writing_clip = True

                        # CSV log
                        log_df = pd.DataFrame([{
                            "Timestamp": timestamp,
                            "Activity": display_class,
                            "Confidence": display_pct,
                            "ClipPath": clip_filename,
                        }])
                        log_file = "suspicious_log.csv"
                        if not os.path.exists(log_file):
                            log_df.to_csv(log_file, index=False)
                        else:
                            log_df.to_csv(log_file, mode="a", header=False, index=False)

                else:
                    cv2.putText(output_frame, "Monitoring...", (30, 50),
                                cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 255, 0), 2)

            except Exception:
                pass

        else:
            buf_len = len(engine.frame_buffer)
            cv2.putText(output_frame,
                        f"Buffering... ({buf_len}/16)",
                        (30, 50), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 165, 0), 2)

        # ── Write clip frames ────────────────────────────────────────────
        if writing_clip:
            target = int(fps * (PRE_EVENT_SECONDS + POST_EVENT_SECONDS))
            if clip_frames_written < target:
                clip_writer.write(frame)
                clip_frames_written += 1
            else:
                clip_writer.release()
                clip_writer = None
                writing_clip = False

                _dispatch_post_clip_actions_for_video(clip_filename)

        # ── Encode & yield MJPEG chunk ───────────────────────────────────
        ret, buffer = cv2.imencode(".jpg", output_frame)
        yield (b"--frame\r\n"
               b"Content-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n")

        await asyncio.sleep(0.01)

    if clip_writer is not None:
        clip_writer.release()

    vs.release()

    try:
        os.remove(video_path)
    except Exception as e:
        print(f"[VideoService] Failed to cleanup temp file {video_path}: {e}")

    stream_data["is_finished"] = True
    await event_queue.put({"type": "finish"})


# ═════════════════════════════════════════════════════════════════════════════
#  Helpers — post‑clip actions (email, HITL copy)
# ═════════════════════════════════════════════════════════════════════════════

def _reencode_for_browser(filepath: str) -> None:
    """Re-encode mp4v clip to H.264 using ffmpeg for browser playback."""
    if not os.path.exists(filepath):
        return
    tmp = filepath + ".tmp.mp4"
    try:
        result = subprocess.run(
            ["ffmpeg", "-y", "-i", filepath, "-c:v", "libx264",
             "-preset", "ultrafast", "-crf", "28", "-an", tmp],
            capture_output=True, timeout=30,
        )
        if result.returncode == 0 and os.path.exists(tmp):
            os.replace(tmp, filepath)
            print(f"[VideoService] Re-encoded {os.path.basename(filepath)} → H.264")
        else:
            if os.path.exists(tmp):
                os.remove(tmp)
            print(f"[VideoService] ffmpeg re-encode failed, keeping original")
    except FileNotFoundError:
        print("[VideoService] ffmpeg not found — clips may not play in browser")
    except Exception as e:
        if os.path.exists(tmp):
            os.remove(tmp)
        print(f"[VideoService] Re-encode error: {e}")


def _dispatch_post_clip_actions(alert_context: dict | None):
    """Send email alert and copy to Review_Clips after a camera clip is saved."""
    if not alert_context or not alert_context.get("filename"):
        return

    # Re-encode for browser playback
    _reencode_for_browser(alert_context["filename"])

    last_activity, last_conf, last_ts = _read_last_log_entry()

    # Copy to HITL review queue (skip NormalVideos)
    try:
        if last_activity and "NormalVideos" not in last_activity:
            os.makedirs("dataset/Review_Clips", exist_ok=True)
            shutil.copy(
                alert_context["filename"],
                f"dataset/Review_Clips/{os.path.basename(alert_context['filename'])}",
            )
    except Exception as e:
        print(f"[VideoService] Failed to copy to Review_Clips: {e}")

    # Fire email in background
    _email_in_background(last_activity, last_conf, last_ts,
                         alert_context["filename"],
                         os.path.basename(alert_context["filename"]))


def _dispatch_post_clip_actions_for_video(clip_filename: str | None):
    """Post-clip actions specifically for uploaded-video streams."""
    if not clip_filename:
        return

    # Re-encode for browser playback
    _reencode_for_browser(clip_filename)

    last_activity, last_conf, last_ts = _read_last_log_entry()

    # Copy to HITL review queue (skip NormalVideos)
    try:
        if last_activity and "NormalVideos" not in last_activity:
            os.makedirs("dataset/Review_Clips", exist_ok=True)
            shutil.copy(
                clip_filename,
                f"dataset/Review_Clips/{os.path.basename(clip_filename)}",
            )
    except Exception as e:
        print(f"[VideoService] Failed to copy to Review_Clips: {e}")

    _email_in_background(last_activity, last_conf, last_ts,
                         clip_filename, os.path.basename(clip_filename))


def _read_last_log_entry() -> tuple:
    """Read the last row from suspicious_log.csv."""
    try:
        df = pd.read_csv("suspicious_log.csv")
        if not df.empty:
            row = df.iloc[-1]
            return str(row["Activity"]), float(row["Confidence"]), str(row["Timestamp"])
    except Exception:
        pass
    return "Unknown Anomaly", 0.0, "0:00:00"


def _email_in_background(activity, conf, ts, clip_path, vid_name):
    """Dispatch email alert on a background thread."""
    def _send():
        try:
            send_alert_email(activity, conf, ts, clip_path, vid_name)
        except Exception as e:
            print(f"[VideoService] Email error: {e}")

    try:
        asyncio.get_event_loop().run_in_executor(None, _send)
    except RuntimeError:
        # No running event loop — skip
        pass
