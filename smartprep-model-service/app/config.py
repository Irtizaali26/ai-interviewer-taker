"""Environment-driven settings for the model service."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _path(value: str) -> Path:
    p = Path(value)
    return p if p.is_absolute() else (ROOT / p).resolve()


MODEL_ENABLED = os.getenv("MODEL_ENABLED", "true").lower() != "false"
MODEL_DIR = _path(os.getenv("MODEL_DIR", "../smart_prep_Model"))
# Optional Hugging Face Hub repo id (e.g. "your-name/smartprep-flan-t5-dbms").
# Used when MODEL_DIR doesn't exist — how the deployed service gets the weights,
# since the ~1 GB model file is not committed to git.
MODEL_REPO = os.getenv("MODEL_REPO", "").strip()
# Optional shared secret. When set, every endpoint except /health requires the
# header "X-API-Key: <value>" (the Node backend sends MODEL_SERVICE_API_KEY).
API_KEY = os.getenv("API_KEY", "").strip()
MODEL_DEVICE = os.getenv("MODEL_DEVICE", "auto")  # auto | cpu | cuda
QUESTION_SOURCE = os.getenv("QUESTION_SOURCE", "bank")  # bank | model
DATASET_PATH = _path(os.getenv("DATASET_PATH", "data/smartprep_dbms_dataset.csv"))
PROMPTS_PATH = ROOT / "prompts.json"


def model_source() -> str:
    """Local folder when present, else the Hub repo id (if configured)."""
    if MODEL_DIR.exists() or not MODEL_REPO:
        return str(MODEL_DIR)
    return MODEL_REPO


# Subjects for which the dataset bank + fine-tuned model apply.
SUBJECT_MODEL_TYPES = {"database"}
