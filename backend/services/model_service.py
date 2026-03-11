"""
Model Service — loads the trained TimeDistributed(ResNet50)+LSTM model.

Uses tf.keras to rebuild the model architecture and h5py to load weights
precisely by path, avoiding Keras version incompatibilities with the
Colab-trained .h5 file.

Automatically loads the latest versioned model via model_version.py.
"""

import os
import numpy as np
import tensorflow as tf
import h5py
import cv2

from core.config import (
    SEQUENCE_LENGTH,
    IMG_SIZE,
    NUM_CLASSES,
    CLASS_NAMES,
    NORMAL_IDX,
)
from services.model_version import get_latest_model_path


# ═════════════════════════════════════════════════════════════════════════════
#  Precise Weight Loader — reads h5 keys directly (avoids load_model)
# ═════════════════════════════════════════════════════════════════════════════

def _load_weights_precise(model: tf.keras.Model, h5_path: str):
    """
    Load weights by exact h5 key paths confirmed from the trained model.
    """
    print("[ModelService] Loading weights using exact h5 path mapping...")

    with h5py.File(h5_path, "r") as f:

        def read(key):
            if key in f:
                return np.array(f[key])
            alt = key.replace("/lstm_cell/", "/")
            if alt in f:
                return np.array(f[alt])
            return None

        loaded = 0

        # ── Dense(128) ───────────────────────────────────────────────────
        for layer in model.layers:
            if isinstance(layer, tf.keras.layers.Dense) and layer.units == 128:
                k = read("model_weights/dense/dense/kernel")
                b = read("model_weights/dense/dense/bias")
                if k is not None and b is not None:
                    layer.kernel.assign(k)
                    layer.bias.assign(b)
                    loaded += 1
                    print("  [OK] Dense(128) weights loaded")
                break

        # ── Dense(14) — output layer ─────────────────────────────────────
        for layer in model.layers:
            if isinstance(layer, tf.keras.layers.Dense) and layer.units == NUM_CLASSES:
                k = read("model_weights/dense_1/dense_1/kernel")
                b = read("model_weights/dense_1/dense_1/bias")
                if k is not None and b is not None:
                    layer.kernel.assign(k)
                    layer.bias.assign(b)
                    loaded += 1
                    print(f"  [OK] Dense({NUM_CLASSES}) output weights loaded")
                break

        # ── LSTM(256) ────────────────────────────────────────────────────
        for layer in model.layers:
            if isinstance(layer, tf.keras.layers.LSTM):
                k  = read("model_weights/lstm/lstm/lstm_cell/kernel")
                rk = read("model_weights/lstm/lstm/lstm_cell/recurrent_kernel")
                b  = read("model_weights/lstm/lstm/lstm_cell/bias")
                if k is not None and rk is not None and b is not None:
                    layer.cell.kernel.assign(k)
                    layer.cell.recurrent_kernel.assign(rk)
                    layer.cell.bias.assign(b)
                    loaded += 1
                    print("  [OK] LSTM(256) weights loaded")
                break

        # ── ResNet50 inside TimeDistributed ──────────────────────────────
        resnet_loaded = 0
        for layer in model.layers:
            if isinstance(layer, tf.keras.layers.TimeDistributed):
                inner = layer.layer
                for sublayer in inner.layers:
                    sname = sublayer.name
                    prefix = f"model_weights/time_distributed/{sname}"
                    weights_set = []
                    for var in sublayer.trainable_variables + sublayer.non_trainable_variables:
                        vname = var.name.split("/")[-1].replace(":0", "")
                        h5key = f"{prefix}/{vname}"
                        arr = read(h5key)
                        if arr is not None and arr.shape == tuple(var.shape):
                            weights_set.append((var, arr))
                    for var, arr in weights_set:
                        var.assign(arr)
                        resnet_loaded += 1
                if resnet_loaded > 0:
                    print(f"  [OK] ResNet50: {resnet_loaded} weight tensors loaded")
                    loaded += 1
                break

    print(f"[ModelService] Precise loading complete: {loaded}/4 layer groups loaded.")
    return model


def _reload_with_imagenet_cnn(model: tf.keras.Model, h5_path: str):
    """Fallback: use ImageNet CNN weights + h5 LSTM/Dense weights."""
    print("[ModelService] Falling back to ImageNet CNN + h5 LSTM/Dense...")
    imagenet_cnn = tf.keras.applications.ResNet50(
        weights="imagenet", include_top=False,
        input_shape=(IMG_SIZE[0], IMG_SIZE[1], 3))

    for layer in model.layers:
        if isinstance(layer, tf.keras.layers.TimeDistributed):
            inner = layer.layer
            for i, sublayer in enumerate(inner.layers):
                src = imagenet_cnn.layers[i] if i < len(imagenet_cnn.layers) else None
                if src and len(src.get_weights()) > 0:
                    try:
                        inner.layers[i].set_weights(src.get_weights())
                    except Exception:
                        pass
            break

    with h5py.File(h5_path, "r") as f:
        def _r(key):
            return np.array(f[key]) if key in f else None

        for layer in model.layers:
            if isinstance(layer, tf.keras.layers.LSTM):
                k  = _r("model_weights/lstm/lstm/lstm_cell/kernel")
                rk = _r("model_weights/lstm/lstm/lstm_cell/recurrent_kernel")
                b  = _r("model_weights/lstm/lstm/lstm_cell/bias")
                if all(x is not None for x in [k, rk, b]):
                    layer.cell.kernel.assign(k)
                    layer.cell.recurrent_kernel.assign(rk)
                    layer.cell.bias.assign(b)
            if isinstance(layer, tf.keras.layers.Dense) and layer.units == 128:
                k = _r("model_weights/dense/dense/kernel")
                b = _r("model_weights/dense/dense/bias")
                if k is not None and b is not None:
                    layer.kernel.assign(k)
                    layer.bias.assign(b)
            if isinstance(layer, tf.keras.layers.Dense) and layer.units == NUM_CLASSES:
                k = _r("model_weights/dense_1/dense_1/kernel")
                b = _r("model_weights/dense_1/dense_1/bias")
                if k is not None and b is not None:
                    layer.kernel.assign(k)
                    layer.bias.assign(b)


# ═════════════════════════════════════════════════════════════════════════════
#  Model Builder
# ═════════════════════════════════════════════════════════════════════════════

def build_model() -> tf.keras.Model:
    """Build the TimeDistributed(ResNet50) + LSTM architecture."""
    print(f"[ModelService] Building model ({NUM_CLASSES} classes)...")
    cnn = tf.keras.applications.ResNet50(
        weights=None,
        include_top=False,
        input_shape=(IMG_SIZE[0], IMG_SIZE[1], 3),
    )
    model = tf.keras.Sequential([
        tf.keras.layers.TimeDistributed(
            cnn,
            input_shape=(SEQUENCE_LENGTH, IMG_SIZE[0], IMG_SIZE[1], 3),
        ),
        tf.keras.layers.TimeDistributed(tf.keras.layers.GlobalAveragePooling2D()),
        tf.keras.layers.LSTM(256),
        tf.keras.layers.Dense(128, activation="relu"),
        tf.keras.layers.Dropout(0.5),
        tf.keras.layers.Dense(NUM_CLASSES, activation="softmax"),
    ])
    return model


# ═════════════════════════════════════════════════════════════════════════════
#  Master Load — auto-detects latest versioned model
# ═════════════════════════════════════════════════════════════════════════════

def _load_model() -> tf.keras.Model:
    """
    Load the latest versioned model.

    Priority:
      1. Cached .keras next to original .h5
      2. Rebuild architecture + precise h5 weight loading
    """
    h5_path = get_latest_model_path()
    keras_path = h5_path.replace(".h5", ".keras")
    print(f"[ModelService] Latest model: {h5_path}")

    # ── Try cached .keras ────────────────────────────────────────────────
    if os.path.exists(keras_path):
        try:
            m = tf.keras.models.load_model(keras_path, compile=False)
            if m.layers[-1].units == NUM_CLASSES:
                dummy = np.random.rand(
                    1, SEQUENCE_LENGTH, IMG_SIZE[0], IMG_SIZE[1], 3
                ).astype(np.float32)
                out = m(dummy, training=False).numpy()[0]
                if not np.any(np.isnan(out)):
                    print(f"[ModelService] Loaded cached {keras_path} ✓")
                    return m
            os.remove(keras_path)
        except Exception:
            if os.path.exists(keras_path):
                os.remove(keras_path)

    # ── Rebuild from h5 ──────────────────────────────────────────────────
    if not os.path.exists(h5_path):
        raise FileNotFoundError(f"Model not found: {h5_path}")

    model = build_model()
    model = _load_weights_precise(model, h5_path)

    # Validate
    print("[ModelService] Validating loaded weights...")
    dummy = np.random.rand(
        1, SEQUENCE_LENGTH, IMG_SIZE[0], IMG_SIZE[1], 3
    ).astype(np.float32)
    out = model(dummy, training=False).numpy()[0]

    if np.any(np.isnan(out)):
        print("[ModelService] NaN detected — falling back to ImageNet ResNet50.")
        _reload_with_imagenet_cnn(model, h5_path)
        out = model(dummy, training=False).numpy()[0]

    if np.any(np.isnan(out)):
        print("[ModelService] ERROR: Still NaN. Check your model file.")
    else:
        top = CLASS_NAMES[int(np.argmax(out))]
        print(f"[ModelService] Validation passed — dummy: {top}, sum={out.sum():.3f}")

    # Cache as .keras
    try:
        model.save(keras_path)
        print(f"[ModelService] Cached → {keras_path}")
    except Exception as e:
        print(f"[ModelService] Cache save warning: {e}")

    return model


# ═════════════════════════════════════════════════════════════════════════════
#  Feature Extractor — CNN features from single frames
# ═════════════════════════════════════════════════════════════════════════════

class FeatureExtractor:
    """Wraps the ResNet50 CNN for per-frame feature extraction."""

    def __init__(self, full_model: tf.keras.Model):
        print("[ModelService] Building CNN feature extractor...")
        inner_cnn = None
        for layer in full_model.layers:
            if isinstance(layer, tf.keras.layers.TimeDistributed):
                inner_cnn = layer.layer
                break
        inp = tf.keras.Input(shape=(IMG_SIZE[0], IMG_SIZE[1], 3))
        x = inner_cnn(inp, training=False)
        x = tf.keras.layers.GlobalAveragePooling2D()(x)
        self.extractor = tf.keras.Model(inputs=inp, outputs=x)

    def extract(self, frame_bgr: np.ndarray) -> np.ndarray:
        """Extract 2048-d feature vector from a single BGR frame."""
        rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        resized = cv2.resize(rgb, IMG_SIZE)
        batch = tf.keras.applications.resnet50.preprocess_input(
            resized.astype(np.float32)[np.newaxis]
        )
        feat = self.extractor(batch, training=False).numpy()[0]
        if np.any(np.isnan(feat)):
            feat = np.zeros_like(feat)
        return feat


# ═════════════════════════════════════════════════════════════════════════════
#  LSTM Head — sequence classification on feature vectors
# ═════════════════════════════════════════════════════════════════════════════

class LSTMHead:
    """Wraps the LSTM + Dense layers for sequence classification."""

    def __init__(self, full_model: tf.keras.Model):
        upper = [l for l in full_model.layers
                 if isinstance(l, (tf.keras.layers.LSTM,
                                   tf.keras.layers.Dense,
                                   tf.keras.layers.Dropout))]
        print(f"[ModelService] LSTM head: {[l.name for l in upper]}")
        inp = tf.keras.Input(shape=(SEQUENCE_LENGTH, 2048))
        x = inp
        for layer in upper:
            x = layer(x)
        self.model = tf.keras.Model(inputs=inp, outputs=x)

    def predict(self, seq: np.ndarray) -> np.ndarray:
        """Predict from a (SEQUENCE_LENGTH, 2048) feature sequence."""
        probs = self.model(seq[np.newaxis], training=False).numpy()[0]
        if np.any(np.isnan(probs)):
            return np.ones(NUM_CLASSES) / NUM_CLASSES
        return probs


# ═════════════════════════════════════════════════════════════════════════════
#  Module‑level singletons (loaded on startup via import in app.py)
# ═════════════════════════════════════════════════════════════════════════════

model = _load_model()
cnn_extractor = FeatureExtractor(model)
lstm_head = LSTMHead(model)

class_names = CLASS_NAMES
normal_idx = NORMAL_IDX
num_classes = NUM_CLASSES

print(f"[ModelService] Classes ({len(class_names)}): {class_names}")
print(f"[ModelService] Normal class index: {normal_idx}")
print("[ModelService] ✅ Ready for inference.")
