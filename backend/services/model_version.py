"""
Model Version Manager — handles model versioning, discovery, and metadata.

Provides automatic detection of the latest trained model and creates
new version directories for each training run.
"""

import os
import json
import datetime

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")
METADATA_FILE = os.path.join(MODELS_DIR, "metadata.json")

# ── Fallback for legacy layout (model/best_model.h5) ────────────────────────
LEGACY_MODEL_PATH = os.path.join(
    os.path.dirname(os.path.dirname(__file__)), "model", "best_model.h5"
)


def _read_metadata() -> dict:
    """Read the metadata.json file, or return an empty default."""
    if os.path.exists(METADATA_FILE):
        with open(METADATA_FILE, "r") as f:
            return json.load(f)
    return {"latest_version": 0, "models": []}


def _write_metadata(data: dict) -> None:
    """Write the metadata.json file."""
    os.makedirs(MODELS_DIR, exist_ok=True)
    with open(METADATA_FILE, "w") as f:
        json.dump(data, f, indent=4)


def get_latest_version() -> int:
    """Return the latest model version number (0 if none exist)."""
    meta = _read_metadata()
    return meta.get("latest_version", 0)


def get_latest_model_path() -> str:
    """
    Return the absolute path to the latest model .h5 file.

    Falls back to the legacy ``model/best_model.h5`` if the versioned
    directory does not exist yet.
    """
    meta = _read_metadata()
    version = meta.get("latest_version", 0)

    if version > 0:
        # Use relative path from metadata, resolve to absolute
        for entry in reversed(meta.get("models", [])):
            if entry["version"] == version:
                rel_path = entry["path"]
                abs_path = os.path.join(
                    os.path.dirname(os.path.dirname(__file__)), rel_path
                )
                if os.path.exists(abs_path):
                    return abs_path

    # Fallback: check versioned dirs by scanning filesystem
    if os.path.isdir(MODELS_DIR):
        versions = []
        for d in os.listdir(MODELS_DIR):
            if d.startswith("model_v"):
                try:
                    v = int(d.replace("model_v", ""))
                    h5 = os.path.join(MODELS_DIR, d, "model.h5")
                    if os.path.exists(h5):
                        versions.append((v, h5))
                except ValueError:
                    pass
        if versions:
            versions.sort(key=lambda x: x[0], reverse=True)
            return versions[0][1]

    # Final fallback: legacy path
    if os.path.exists(LEGACY_MODEL_PATH):
        return LEGACY_MODEL_PATH

    raise FileNotFoundError(
        f"No model found in {MODELS_DIR}/ or at {LEGACY_MODEL_PATH}"
    )


def get_all_versions() -> list[dict]:
    """Return metadata for all trained model versions."""
    meta = _read_metadata()
    return meta.get("models", [])


def register_new_version(
    source: str = "training",
    notes: str = "",
    accuracy: float | None = None,
    epochs: int | None = None,
) -> tuple[str, int]:
    """
    Create a new version directory and register it in metadata.

    Returns
    -------
    (model_save_path, new_version)
        The absolute path to save the new model, and the version number.
    """
    meta = _read_metadata()
    new_version = meta.get("latest_version", 0) + 1

    version_dir = os.path.join(MODELS_DIR, f"model_v{new_version}")
    os.makedirs(version_dir, exist_ok=True)
    model_path = os.path.join(version_dir, "model.h5")

    entry = {
        "version": new_version,
        "path": f"models/model_v{new_version}/model.h5",
        "created": datetime.datetime.now().isoformat(),
        "source": source,
        "notes": notes,
    }
    if accuracy is not None:
        entry["accuracy"] = accuracy
    if epochs is not None:
        entry["epochs"] = epochs

    meta["latest_version"] = new_version
    meta["models"].append(entry)
    _write_metadata(meta)

    print(f"[VersionManager] Registered model_v{new_version} → {model_path}")
    return model_path, new_version
