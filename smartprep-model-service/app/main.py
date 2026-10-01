"""SmartPrep model service (FastAPI). Run: uvicorn app.main:app --port 8000"""
from contextlib import asynccontextmanager
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from . import config, llm
from .bank import load_bank, pick_questions
from .scoring import Scorer

state: dict = {}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    bank = load_bank()
    state["bank"] = bank
    state["scorer"] = Scorer(bank)
    llm.start_loading()  # background thread so the API answers immediately
    yield


app = FastAPI(title="SmartPrep Model Service", lifespan=lifespan)


class QuestionsReq(BaseModel):
    subject: str = "database"
    difficulty: str = "medium"
    count: int = Field(5, ge=1, le=20)


class ScoreItem(BaseModel):
    question: str
    answer: str = ""
    duration_sec: Optional[float] = None


class ScoreReq(BaseModel):
    subject: str = "database"
    items: List[ScoreItem]
    candidate_ids: List[str] = []
    use_model: bool = True


class GenerateReq(BaseModel):
    prompt: str
    max_new_tokens: int = 96
    num_beams: int = 2


@app.get("/health")
def health():
    return {"status": "ok", "questionBank": len(state.get("bank", {})), "model": llm.status(),
            "questionSource": config.QUESTION_SOURCE}


@app.get("/topics")
def topics():
    counts: dict = {}
    for q in state["bank"].values():
        counts[q.topic] = counts.get(q.topic, 0) + 1
    return {"topics": counts}


@app.post("/questions")
def questions(req: QuestionsReq):
    if req.subject not in config.SUBJECT_MODEL_TYPES:
        raise HTTPException(400, f"No question bank for subject '{req.subject}'.")
    picked = pick_questions(state["bank"], req.difficulty, req.count)
    use_model = config.QUESTION_SOURCE == "model" and llm.is_loaded()
    out = []
    for q in picked:
        text = (llm.write_question(q.topic, q.difficulty) if use_model else None) or q.question
        out.append({"question_id": q.question_id, "topic": q.topic, "difficulty": q.difficulty.lower(),
                    "question": text, "follow_up": q.follow_up})
    return {"questions": out, "source": "model" if use_model else "bank", "modelState": llm.status()["state"]}


@app.post("/score")
def score(req: ScoreReq):
    result = state["scorer"].score_session(
        req.subject, [i.model_dump() for i in req.items], req.candidate_ids, use_model=req.use_model
    )
    return result


@app.post("/generate")
def generate(req: GenerateReq):
    if not llm.is_loaded():
        raise HTTPException(503, f"Model not loaded (state: {llm.status()['state']}).")
    return {"output": llm.generate(req.prompt, req.max_new_tokens, req.num_beams)}
