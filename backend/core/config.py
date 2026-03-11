import os
import datetime

# ── Model Config ──────────────────────────────────────────────────────────────
MODELS_DIR = "models"

# ── Temporal Inference Config ─────────────────────────────────────────────────
SEQUENCE_LENGTH = 16                   # Number of frames per temporal sequence
IMG_SIZE = (224, 224)                   # Frame resize target (H, W)
FRAME_SKIP = 5                         # Process every Nth frame for CNN extraction
CONFIDENCE_THRESHOLD = 0.30            # Min anomaly probability to consider a threat
CONSECUTIVE_ALERT_THRESHOLD = 3        # Consecutive predictions needed to trigger alert
PREDICTION_BUFFER_SIZE = 10            # Rolling buffer size for smoothing predictions
PRE_EVENT_SECONDS = 2                  # Seconds of footage to keep before alert
POST_EVENT_SECONDS = 3                 # Seconds of footage to keep after alert

# ── UCF-Crime 14 Classes (alphabetical, matching model output) ────────────────
NUM_CLASSES = 14
CLASS_NAMES = [
    "Abuse",          # 0
    "Arrest",         # 1
    "Arson",          # 2
    "Assault",        # 3
    "Burglary",       # 4
    "Explosion",      # 5
    "Fighting",       # 6
    "NormalVideos",   # 7
    "RoadAccidents",  # 8
    "Robbery",        # 9
    "Shooting",       # 10
    "Shoplifting",    # 11
    "Stealing",       # 12
    "Vandalism",      # 13
]

NORMAL_IDX = CLASS_NAMES.index("NormalVideos")  # 7

# ── Time Utility ──────────────────────────────────────────────────────────────
def format_timestamp(seconds):
    return str(datetime.timedelta(seconds=int(seconds)))
