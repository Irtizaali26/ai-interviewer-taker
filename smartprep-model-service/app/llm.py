"""Loads the merged fine-tuned FLAN-T5 and runs grading / question prompts."""
import json
import re
import threading

from . import config

_prompts = json.loads(config.PROMPTS_PATH.read_text(encoding="utf-8"))

_state = {
    "state": "loading" if config.MODEL_ENABLED else "disabled",
    "device": None,
    "path": config.model_source(),
    "error": None,
}
_model = None
_tokenizer = None
_lock = threading.Lock()

QUALITY_SCORES = {"excellent": 9.5, "good": 7.5, "average": 5.5, "poor": 3.0, "incorrect": 0.5}


def status() -> dict:
    return dict(_state)


def is_loaded() -> bool:
    return _state["state"] == "loaded"


def _load():
    global _model, _tokenizer
    try:
        import torch
        from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

        device = config.MODEL_DEVICE
        if device == "auto":
            device = "cuda" if torch.cuda.is_available() else "cpu"
        _state["device"] = device
        source = config.model_source()
        _tokenizer = AutoTokenizer.from_pretrained(source)
        model = AutoModelForSeq2SeqLM.from_pretrained(source)
        _model = model.to(device).eval()
        _state["state"] = "loaded"
    except Exception as exc:  # the service keeps running on dataset scoring
        _state["state"] = "failed"
        _state["error"] = f"{type(exc).__name__}: {exc}"


def start_loading():
    if config.MODEL_ENABLED:
        threading.Thread(target=_load, daemon=True, name="model-loader").start()


def generate(prompt: str, max_new_tokens: int = 96, num_beams: int = 2) -> str:
    if not is_loaded():
        raise RuntimeError("model not loaded")
    import torch

    with _lock, torch.no_grad():
        enc = _tokenizer(prompt, return_tensors="pt", truncation=True, max_length=512)
        enc = {k: v.to(_state["device"]) for k, v in enc.items()}
        out = _model.generate(**enc, max_new_tokens=max_new_tokens, num_beams=num_beams, do_sample=False)
    return _tokenizer.decode(out[0], skip_special_tokens=True).strip()


def parse_model_output(text: str) -> dict:
    """Tolerant parser -> {score (0-10) | None, quality | None, feedback}."""
    text = (text or "").strip()
    if not text:
        return {"score": None, "quality": None, "feedback": ""}
    lower = text.lower()

    quality = next((q.capitalize() for q in QUALITY_SCORES if re.search(rf"\b{q}\b", lower)), None)
    score = None
    m = re.search(r"score\D{0,3}(\d+(?:\.\d+)?)\s*/\s*(\d+)", lower) or re.search(
        r"(\d+(?:\.\d+)?)\s*/\s*(\d+)", lower
    )
    if m and float(m.group(2)) > 0:
        score = float(m.group(1)) / float(m.group(2)) * 10
    else:
        m = re.search(r"score\D{0,3}(\d+(?:\.\d+)?)", lower) or re.fullmatch(r"\s*(\d+(?:\.\d+)?)\s*", lower)
        if m:
            score = float(m.group(1))
    if score is None and quality:
        score = QUALITY_SCORES[quality.lower()]
    if score is not None:
        score = max(0.0, min(10.0, score))

    fb = re.search(r"feedback\s*:\s*(.+)", text, re.I | re.S)
    if fb:
        feedback = fb.group(1).strip()
    else:  # structured reply without feedback -> let the caller use template feedback
        feedback = "" if re.search(r"quality\s*:|score\s*:", lower) else text
    return {"score": score, "quality": quality, "feedback": feedback}


def grade_answer(question: str, ideal_answer: str, answer: str):
    """Model grade for one answer, or None if unavailable/unparseable."""
    prompt = _prompts["score_prompt"].format(question=question, ideal_answer=ideal_answer, answer=answer)
    try:
        raw = generate(prompt, **_prompts["score_generation"])
    except Exception:
        return None
    parsed = parse_model_output(raw)
    return parsed if parsed["score"] is not None else None


def write_question(topic: str, difficulty: str):
    """Model-written question text, or None (caller keeps the bank wording)."""
    if not is_loaded():
        return None
    prompt = _prompts["question_prompt"].format(difficulty=difficulty.lower(), topic=topic)
    try:
        q = generate(prompt, **_prompts["question_generation"]).strip()
    except Exception:
        return None
    if not 4 <= len(q.split()) <= 45:
        return None
    return q if q.endswith("?") else q + "?"
