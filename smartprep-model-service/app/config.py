"""Environment-driven settings for the model service."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _path(value: str) -> Path:
    p = Path(value)
    return p if p.is_absolute() else (ROOT / p).resolve()


MODEL_ENABLED = os.getenv("MODEL_ENABLED", "true").lower() != "false"
MODEL_DIR = _path(os.getenv("MODEL_DIR", "../smart_prep_Model"))
MODEL_DEVICE = os.getenv("MODEL_DEVICE", "auto")  # auto | cpu | cuda
QUESTION_SOURCE = os.getenv("QUESTION_SOURCE", "bank")  # bank | model
DATASET_PATH = _path(os.getenv("DATASET_PATH", "data/smartprep_dbms_dataset.csv"))
PROMPTS_PATH = ROOT / "prompts.json"

# Subjects for which the dataset bank + fine-tuned model apply.
SUBJECT_MODEL_TYPES = {"database"}
