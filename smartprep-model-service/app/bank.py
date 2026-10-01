"""Question bank built from the DBMS dataset (one entry per question_id)."""
import csv
import random
from collections import defaultdict
from dataclasses import dataclass, field

from .config import DATASET_PATH


@dataclass
class BankQuestion:
    question_id: str
    topic: str
    difficulty: str
    question: str
    ideal_answer: str
    follow_up: str
    keywords: list = field(default_factory=list)


def load_bank() -> dict:
    """Return {question_id: BankQuestion}. The dataset repeats each question with
    five candidate answers; only the first row per question_id is needed."""
    bank: dict = {}
    with open(DATASET_PATH, encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            qid = row["question_id"]
            if qid in bank:
                continue
            bank[qid] = BankQuestion(
                question_id=qid,
                topic=row["topic"],
                difficulty=row["difficulty"],
                question=row["question"].strip(),
                ideal_answer=row["ideal_answer"].strip(),
                follow_up=(row.get("follow_up_question") or "").strip(),
                keywords=[k.strip() for k in (row.get("keywords") or "").split(";") if k.strip()],
            )
    return bank


def pick_questions(bank: dict, difficulty: str, count: int, rng=random) -> list:
    """Topic-balanced pick: round-robin over shuffled topics at the requested
    difficulty, topping up from neighbouring difficulties if a level runs short."""
    order = {
        "Easy": ["Easy", "Medium", "Hard"],
        "Medium": ["Medium", "Easy", "Hard"],
        "Hard": ["Hard", "Medium", "Easy"],
    }.get(difficulty.capitalize(), ["Medium", "Easy", "Hard"])
    chosen: list = []
    used_ids: set = set()
    for level in order:
        by_topic = defaultdict(list)
        for q in bank.values():
            if q.difficulty == level and q.question_id not in used_ids:
                by_topic[q.topic].append(q)
        topics = list(by_topic)
        rng.shuffle(topics)
        for lst in by_topic.values():
            rng.shuffle(lst)
        while topics and len(chosen) < count:
            for t in list(topics):
                if not by_topic[t]:
                    topics.remove(t)
                    continue
                q = by_topic[t].pop()
                chosen.append(q)
                used_ids.add(q.question_id)
                if len(chosen) >= count:
                    break
        if len(chosen) >= count:
            break
    return chosen
