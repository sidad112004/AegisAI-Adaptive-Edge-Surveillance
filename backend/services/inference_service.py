"""
Inference Service — temporal‑sequence prediction engine.

Uses per-frame CNN feature extraction (FeatureExtractor) plus a
rolling 16-frame feature buffer fed to the LSTM head.  Includes
prediction smoothing (rolling average + majority voting) and
asynchronous inference via ThreadPoolExecutor.
"""

import asyncio
from collections import deque, Counter
from concurrent.futures import ThreadPoolExecutor

import numpy as np

from core.config import (
    SEQUENCE_LENGTH,
    CONFIDENCE_THRESHOLD,
    CONSECUTIVE_ALERT_THRESHOLD,
    PREDICTION_BUFFER_SIZE,
    NUM_CLASSES,
    NORMAL_IDX,
)
from services.model_service import cnn_extractor, lstm_head, class_names

# Shared thread pool for running predictions off the async event loop
_executor = ThreadPoolExecutor(max_workers=2)


class TemporalInferenceEngine:
    """
    Encapsulates the temporal inference pipeline for one video / camera stream.

    Instead of feeding raw frames into model.predict(), this engine:
      1. Extracts a 2048-d feature per frame via the CNN extractor
      2. Buffers features in a rolling deque(maxlen=16)
      3. When full, runs the LSTM head on the feature sequence

    Usage::

        engine = TemporalInferenceEngine()
        for frame in video_frames:
            engine.add_frame(frame)
            if engine.is_ready():
                cls, conf, probs = engine.predict()
                smoothed = engine.get_smoothed_prediction()
                if engine.should_trigger_alert():
                    ...  # fire alert
    """

    def __init__(self):
        # Rolling buffer of 2048-d features (one per frame)
        self.frame_buffer: deque = deque(maxlen=SEQUENCE_LENGTH)

        # Recent prediction results for temporal smoothing
        # Each entry: (class_index, probabilities)
        self.prediction_buffer: deque = deque(maxlen=PREDICTION_BUFFER_SIZE)

        # Consecutive count of predictions above threshold
        self._consecutive_alert_count: int = 0

        # Cache the last raw prediction
        self._last_prediction: tuple | None = None  # (class_name, confidence, probs)
        self.last_label: str = "Waiting..."
        self.last_confidence: float = 0.0
        self.last_probs: np.ndarray = np.ones(NUM_CLASSES) / NUM_CLASSES

    # ── Frame Processing ─────────────────────────────────────────────────

    def add_frame(self, frame: np.ndarray) -> None:
        """Extract features from *frame* (BGR) and append to the rolling buffer."""
        feat = cnn_extractor.extract(frame)
        self.frame_buffer.append(feat)

    # ── Readiness ─────────────────────────────────────────────────────────

    def is_ready(self) -> bool:
        """True when the buffer has exactly SEQUENCE_LENGTH features."""
        return len(self.frame_buffer) == SEQUENCE_LENGTH

    # ── Synchronous Prediction ────────────────────────────────────────────

    def predict(self) -> tuple:
        """
        Run LSTM head inference on the current 16-feature buffer.

        Returns
        -------
        (class_name, confidence, probabilities)
            *confidence* is in **[0, 1]** (fraction, not percentage).
        """
        if not self.is_ready():
            raise RuntimeError(
                f"Frame buffer has {len(self.frame_buffer)}/{SEQUENCE_LENGTH} features — not ready."
            )

        # Shape: (SEQUENCE_LENGTH, 2048)
        sequence = np.array(list(self.frame_buffer))
        probs = lstm_head.predict(sequence)  # shape (NUM_CLASSES,)

        best_idx = int(np.argmax(probs))
        confidence = float(probs[best_idx])
        class_name = class_names[best_idx]

        # Store in prediction buffer for smoothing
        self.prediction_buffer.append((best_idx, probs))

        # Update consecutive alert counter (alert if non-normal with high confidence)
        is_anomaly = (best_idx != NORMAL_IDX and confidence > CONFIDENCE_THRESHOLD)
        if is_anomaly:
            self._consecutive_alert_count += 1
        else:
            self._consecutive_alert_count = 0

        self._last_prediction = (class_name, confidence, probs)
        self.last_label = class_name
        self.last_confidence = confidence
        self.last_probs = probs
        return class_name, confidence, probs

    # ── Async Prediction (non‑blocking) ───────────────────────────────────

    async def predict_async(self) -> tuple:
        """Run ``predict()`` in a thread pool so the video stream is not blocked."""
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(_executor, self.predict)

    # ── Smoothed Prediction ───────────────────────────────────────────────

    def get_smoothed_prediction(self) -> tuple:
        """
        Return the temporally smoothed prediction using:
        1. Rolling average of probabilities across the prediction buffer
        2. Majority voting for the final class name

        Returns
        -------
        (class_name, smoothed_confidence)
            *smoothed_confidence* is in **[0, 1]**.
        """
        if not self.prediction_buffer:
            return "NormalVideos", 0.0

        # ── Rolling average ───────────────────────────────────────────────
        all_probs = np.array([p[1] for p in self.prediction_buffer])
        avg_probs = all_probs.mean(axis=0)

        avg_best_idx = int(np.argmax(avg_probs))
        avg_confidence = float(avg_probs[avg_best_idx])

        # ── Majority voting ───────────────────────────────────────────────
        votes = Counter(p[0] for p in self.prediction_buffer)
        majority_idx, _count = votes.most_common(1)[0]

        # Use majority class but rolling‑average confidence
        final_class = class_names[majority_idx]
        final_confidence = avg_confidence

        return final_class, final_confidence

    # ── Alert Decision ────────────────────────────────────────────────────

    def should_trigger_alert(self) -> bool:
        """
        Alert fires when anomaly confidence > CONFIDENCE_THRESHOLD for
        at least CONSECUTIVE_ALERT_THRESHOLD consecutive predictions.
        """
        return self._consecutive_alert_count >= CONSECUTIVE_ALERT_THRESHOLD

    def reset_alert_counter(self) -> None:
        """Reset the consecutive alert counter (call after an alert is fired)."""
        self._consecutive_alert_count = 0

    @property
    def last_prediction(self) -> tuple | None:
        return self._last_prediction
