"""
Training Script — TimeDistributed(ResNet50) + LSTM for video classification.

Supports:
  * Standard training from scratch   →  python train.py
  * Incremental training (fine-tune)  →  python train.py --incremental
  * Custom epochs / learning rate     →  python train.py --epochs 20 --lr 1e-4

Each training run auto-creates a new model version (model_v1, model_v2, …).
Dataset format:
  dataset/Train/<ClassName>/frame_*.jpg   (extracted video frames)
  dataset/Test/<ClassName>/frame_*.jpg
"""

import os
import argparse
import cv2
import numpy as np
import json
import datetime

import tensorflow as tf
from tensorflow.keras.applications.resnet50 import preprocess_input
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint

from core.config import (
    SEQUENCE_LENGTH,
    IMG_SIZE,
    NUM_CLASSES,
    CLASS_NAMES,
)
from services.model_version import (
    get_latest_model_path,
    get_latest_version,
    register_new_version,
)

# ═════════════════════════════════════════════════════════════════════════════
#  Configuration
# ═════════════════════════════════════════════════════════════════════════════

TRAIN_DIR = "dataset/Train"
TEST_DIR  = "dataset/Test"

IMG_HEIGHT, IMG_WIDTH = IMG_SIZE
BATCH_SIZE = 32
DEFAULT_EPOCHS = 10
DEFAULT_LR = 1e-4


# ═════════════════════════════════════════════════════════════════════════════
#  Model Builder (same architecture as inference)
# ═════════════════════════════════════════════════════════════════════════════

def build_model(weights="imagenet") -> tf.keras.Model:
    """Build the TimeDistributed(ResNet50) + LSTM model."""
    print(f"[Train] Building model ({NUM_CLASSES} classes)...")
    cnn = tf.keras.applications.ResNet50(
        weights=weights,
        include_top=False,
        input_shape=(IMG_HEIGHT, IMG_WIDTH, 3),
    )
    model = tf.keras.Sequential([
        tf.keras.layers.TimeDistributed(
            cnn,
            input_shape=(SEQUENCE_LENGTH, IMG_HEIGHT, IMG_WIDTH, 3),
        ),
        tf.keras.layers.TimeDistributed(tf.keras.layers.GlobalAveragePooling2D()),
        tf.keras.layers.LSTM(256),
        tf.keras.layers.Dense(128, activation="relu"),
        tf.keras.layers.Dropout(0.5),
        tf.keras.layers.Dense(NUM_CLASSES, activation="softmax"),
    ])
    return model


# ═════════════════════════════════════════════════════════════════════════════
#  Video Frame Sequence Generator
# ═════════════════════════════════════════════════════════════════════════════

class VideoSequenceGenerator(tf.keras.utils.Sequence):
    """
    Generates batches of 16-frame sequences from video directories.

    Expected layout:
        base_dir/<ClassName>/video1.mp4
        base_dir/<ClassName>/video2.avi
        ...

    Each video is split into non-overlapping 16-frame clips.
    """

    def __init__(self, base_dir: str, batch_size: int = 8,
                 shuffle: bool = True, augment: bool = False):
        self.batch_size = batch_size
        self.shuffle = shuffle
        self.augment = augment

        # Discover all video clips (each = one sequence of SEQUENCE_LENGTH frames)
        self.samples = []  # list of (video_path, start_frame, class_idx)
        self.class_to_idx = {name: i for i, name in enumerate(CLASS_NAMES)}

        for cls_name in sorted(os.listdir(base_dir)):
            cls_dir = os.path.join(base_dir, cls_name)
            if not os.path.isdir(cls_dir):
                continue
            if cls_name not in self.class_to_idx:
                continue
            cls_idx = self.class_to_idx[cls_name]

            for fname in sorted(os.listdir(cls_dir)):
                fpath = os.path.join(cls_dir, fname)
                # Support video files
                if fname.lower().endswith(('.mp4', '.avi', '.webm', '.mkv', '.mov')):
                    cap = cv2.VideoCapture(fpath)
                    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
                    cap.release()
                    # Create non-overlapping clips
                    for start in range(0, total - SEQUENCE_LENGTH + 1, SEQUENCE_LENGTH):
                        self.samples.append((fpath, start, cls_idx))

        print(f"[Train] Found {len(self.samples)} sequences from {base_dir}")
        self.indices = np.arange(len(self.samples))
        if self.shuffle:
            np.random.shuffle(self.indices)

    def __len__(self):
        return max(1, len(self.samples) // self.batch_size)

    def __getitem__(self, idx):
        batch_indices = self.indices[idx * self.batch_size:(idx + 1) * self.batch_size]
        X = np.zeros((len(batch_indices), SEQUENCE_LENGTH, IMG_HEIGHT, IMG_WIDTH, 3),
                      dtype=np.float32)
        Y = np.zeros((len(batch_indices), NUM_CLASSES), dtype=np.float32)

        for i, si in enumerate(batch_indices):
            video_path, start_frame, cls_idx = self.samples[si]
            frames = self._read_frames(video_path, start_frame)
            X[i] = frames
            Y[i, cls_idx] = 1.0

        return X, Y

    def _read_frames(self, video_path: str, start_frame: int) -> np.ndarray:
        """Read SEQUENCE_LENGTH frames from a video starting at start_frame."""
        cap = cv2.VideoCapture(video_path)
        cap.set(cv2.CAP_PROP_POS_FRAMES, start_frame)
        frames = []
        for _ in range(SEQUENCE_LENGTH):
            ret, frame = cap.read()
            if not ret:
                # Pad with zeros if video too short
                frames.append(np.zeros((IMG_HEIGHT, IMG_WIDTH, 3), dtype=np.float32))
                continue
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            resized = cv2.resize(rgb, (IMG_WIDTH, IMG_HEIGHT))
            processed = preprocess_input(resized.astype(np.float32))
            if self.augment:
                processed = self._augment_frame(processed)
            frames.append(processed)
        cap.release()
        return np.array(frames)

    @staticmethod
    def _augment_frame(frame: np.ndarray) -> np.ndarray:
        """Simple augmentation: random horizontal flip."""
        if np.random.random() > 0.5:
            frame = np.fliplr(frame)
        return frame

    def on_epoch_end(self):
        if self.shuffle:
            np.random.shuffle(self.indices)


# ═════════════════════════════════════════════════════════════════════════════
#  Standard Training
# ═════════════════════════════════════════════════════════════════════════════

def train_model(epochs: int, lr: float):
    """Train a new model from scratch and save as next version."""
    print("=" * 60)
    print("  Standard Training — TimeDistributed(ResNet50) + LSTM")
    print("=" * 60)

    if not os.path.exists(TRAIN_DIR):
        print(f"[ERROR] Training directory not found: {TRAIN_DIR}")
        print("Place your video files in dataset/Train/<ClassName>/")
        return

    # Create data generators
    train_gen = VideoSequenceGenerator(TRAIN_DIR, batch_size=BATCH_SIZE,
                                       shuffle=True, augment=True)
    val_gen = None
    if os.path.exists(TEST_DIR):
        val_gen = VideoSequenceGenerator(TEST_DIR, batch_size=BATCH_SIZE,
                                          shuffle=False, augment=False)

    if len(train_gen.samples) == 0:
        print("[ERROR] No training samples found. Check dataset structure.")
        return

    # Build model
    model = build_model(weights="imagenet")

    # Freeze CNN layers initially (transfer learning)
    for layer in model.layers:
        if isinstance(layer, tf.keras.layers.TimeDistributed):
            layer.trainable = False

    opt = Adam(learning_rate=lr)
    model.compile(loss="categorical_crossentropy", optimizer=opt, metrics=["accuracy"])
    model.summary()

    # Register new version
    save_path, version = register_new_version(
        source="standard_training",
        notes=f"Trained for {epochs} epochs, lr={lr}",
        epochs=epochs,
    )

    # Callbacks
    callbacks = [
        EarlyStopping(monitor="loss", patience=5, restore_best_weights=True),
        ModelCheckpoint(save_path, save_best_only=True, monitor="loss"),
    ]

    # Train
    print(f"\n[Train] Starting training → model_v{version}")
    H = model.fit(
        train_gen,
        epochs=epochs,
        validation_data=val_gen,
        callbacks=callbacks,
    )

    # Final save
    model.save(save_path)
    final_acc = float(H.history["accuracy"][-1])
    print(f"\n[SUCCESS] Model saved → {save_path}")
    print(f"[INFO] Final accuracy: {final_acc:.4f}")
    print(f"[INFO] Model version: v{version}")


# ═════════════════════════════════════════════════════════════════════════════
#  Incremental Training
# ═════════════════════════════════════════════════════════════════════════════

def train_incremental(epochs: int, lr: float):
    """Load the latest model and continue training with new data."""
    print("=" * 60)
    print("  Incremental Training — Fine-tuning Latest Model")
    print("=" * 60)

    if not os.path.exists(TRAIN_DIR):
        print(f"[ERROR] Training directory not found: {TRAIN_DIR}")
        return

    current_version = get_latest_version()
    if current_version == 0:
        print("[ERROR] No existing model found. Run standard training first.")
        return

    # Load latest model
    latest_path = get_latest_model_path()
    print(f"[Train] Loading model_v{current_version} from {latest_path}...")

    try:
        model = tf.keras.models.load_model(latest_path, compile=False)
        print("[Train] Loaded cached .keras model")
    except Exception:
        # Rebuild and load weights
        from services.model_service import build_model as build_svc_model, _load_weights_precise
        model = build_svc_model()
        model = _load_weights_precise(model, latest_path)

    # Freeze all except LSTM + Dense head (prevents catastrophic forgetting)
    for layer in model.layers:
        if isinstance(layer, tf.keras.layers.TimeDistributed):
            layer.trainable = False

    LOW_LR = lr * 0.1  # Use 10x lower LR for fine-tuning
    opt = Adam(learning_rate=LOW_LR)
    model.compile(loss="categorical_crossentropy", optimizer=opt, metrics=["accuracy"])

    # Data
    train_gen = VideoSequenceGenerator(TRAIN_DIR, batch_size=BATCH_SIZE,
                                       shuffle=True, augment=True)
    val_gen = None
    if os.path.exists(TEST_DIR):
        val_gen = VideoSequenceGenerator(TEST_DIR, batch_size=BATCH_SIZE,
                                          shuffle=False, augment=False)

    if len(train_gen.samples) == 0:
        print("[ERROR] No training samples found.")
        return

    # Register new version
    save_path, version = register_new_version(
        source="incremental_training",
        notes=f"Fine-tuned from v{current_version}, {epochs} epochs, lr={LOW_LR}",
        epochs=epochs,
    )

    callbacks = [
        EarlyStopping(monitor="loss", patience=5, restore_best_weights=True),
    ]

    print(f"\n[Train] Fine-tuning → model_v{version} (based on v{current_version})")
    H = model.fit(
        train_gen,
        epochs=epochs,
        validation_data=val_gen,
        callbacks=callbacks,
    )

    model.save(save_path)
    final_acc = float(H.history["accuracy"][-1])
    print(f"\n[SUCCESS] Incremental model saved → {save_path}")
    print(f"[INFO] Final accuracy: {final_acc:.4f}")
    print(f"[INFO] Model version: v{version}")


# ═════════════════════════════════════════════════════════════════════════════
#  Entry Point
# ═════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Train the Suspicious Activity Detection model"
    )
    parser.add_argument(
        "--incremental", action="store_true",
        help="Fine-tune the latest model instead of training from scratch"
    )
    parser.add_argument("--epochs", type=int, default=DEFAULT_EPOCHS)
    parser.add_argument("--lr", type=float, default=DEFAULT_LR)
    args = parser.parse_args()

    if args.incremental:
        train_incremental(args.epochs, args.lr)
    else:
        train_model(args.epochs, args.lr)
