"""Scoring engine: keyword coverage, TF-IDF relevance, fluency, blended with the
fine-tuned model's grade (see MODEL_CARD.md section 11)."""
import re

from nltk.stem import PorterStemmer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from . import config, llm

_stemmer = PorterStemmer()
_STOP = set(
    """a an the and or but if then so of to in on at by for with from as is are was were be been being it its
    this that these those there here which who what when where why how do does did can could should would
    will may might must not no i you he she we they me my your our their them us also just very more most
    much some any each such than too only into about over under all both have has had""".split()
)
_FILLERS = {"um", "uh", "umm", "uhh", "erm", "hmm", "like", "basically", "actually", "literally"}
MATCH_THRESHOLD = 0.55


def clip(n: float) -> int:
    return int(round(max(0.0, min(100.0, n))))


def tokens(text: str) -> list:
    return re.findall(r"[a-z0-9]+", (text or "").lower())


def stems(text: str) -> set:
    return {_stemmer.stem(w) for w in tokens(text) if w not in _STOP}


class Scorer:
    def __init__(self, bank: dict):
        self.bank = bank
        self.ids = list(bank)
        self.q_vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True)
        self.q_matrix = self.q_vec.fit_transform([bank[i].question for i in self.ids])
        # Fitted on ideal answers so relevance is measured in the same vocabulary.
        self.a_vec = TfidfVectorizer(stop_words="english", sublinear_tf=True)
        self.a_vec.fit([bank[i].ideal_answer for i in self.ids])

    # --- matching -----------------------------------------------------------
    def match(self, question: str, candidate_ids: list):
        """Map the spoken question to a bank entry; planned questions preferred."""
        if not question.strip():
            return None
        sims = cosine_similarity(self.q_vec.transform([question]), self.q_matrix)[0]
        pool = [i for i, qid in enumerate(self.ids) if qid in set(candidate_ids)] or None
        for indices, threshold in ((pool, 0.25), (range(len(self.ids)), MATCH_THRESHOLD)):
            if not indices:
                continue
            best = max(indices, key=lambda i: sims[i])
            if sims[best] >= threshold:
                return self.bank[self.ids[best]]
        return None

    # --- sub-scores ---------------------------------------------------------
    def relevance(self, answer: str, ideal: str) -> int:
        a, b = self.a_vec.transform([answer]), self.a_vec.transform([ideal])
        sim = float(cosine_similarity(a, b)[0][0])
        return clip((sim - 0.05) / (0.70 - 0.05) * 100)

    def keyword_coverage(self, answer: str, keywords: list):
        ans = stems(answer)
        covered, missing = [], []
        for kw in keywords:
            ks = stems(kw)
            hit = bool(ks) and len(ks & ans) / len(ks) >= 0.6
            (covered if hit else missing).append(kw)
        pct = clip(100 * len(covered) / len(keywords)) if keywords else 0
        return pct, covered, missing

    @staticmethod
    def fluency(answer: str, duration_sec=None) -> int:
        words = tokens(answer)
        if not words:
            return 0
        fillers = sum(1 for w in words if w in _FILLERS)
        pace = 85.0
        if duration_sec and duration_sec >= 3:
            wpm = len(words) / (duration_sec / 60)
            pace = 100.0 if 110 <= wpm <= 170 else max(30.0, 100 - abs(110 - wpm if wpm < 110 else wpm - 170))
        filler_part = max(0.0, 100 - fillers / len(words) * 500)
        n = len(words)
        length_part = 100 if n >= 25 else 70 if n >= 12 else 40 if n >= 5 else 15
        return clip(0.45 * pace + 0.35 * filler_part + 0.2 * length_part)

    # --- per item -----------------------------------------------------------
    def score_item(self, subject, question, answer, duration_sec, candidate_ids, use_model):
        answer = (answer or "").strip()
        if len(tokens(answer)) < 2:
            return {"question": question, "answer": answer, "relevance": 0, "keyword": 0, "fluency": 0,
                    "overall": 0, "notes": "No answer was captured for this question."}

        entry = self.match(question, candidate_ids) if subject in config.SUBJECT_MODEL_TYPES else None
        fluency = self.fluency(answer, duration_sec)

        if entry is None:  # no reference answer: judge the answer against the question itself
            q, a = stems(question), stems(answer)
            overlap = len(q & a) / max(1, len(q))
            depth = min(1.0, len(tokens(answer)) / 60)
            relevance = clip(100 * (0.5 * min(1.0, overlap / 0.5) + 0.5 * depth))
            keyword = clip(len(a) * 4)
            overall = clip(0.8 * (0.6 * relevance + 0.4 * keyword) + 0.2 * fluency)
            notes = ("Relevant and well-developed answer." if relevance >= 70 else
                     "Partly relevant. Add more specific detail and a concrete example." if relevance >= 45 else
                     "The answer drifts from the question or is too short. Address the question directly.")
            return {"question": question, "answer": answer, "relevance": relevance, "keyword": keyword,
                    "fluency": fluency, "overall": overall, "notes": notes}

        relevance = self.relevance(answer, entry.ideal_answer)
        keyword, covered, missing = self.keyword_coverage(answer, entry.keywords)
        content = 0.55 * relevance + 0.45 * keyword

        grade = llm.grade_answer(entry.question, entry.ideal_answer, answer) if use_model else None
        if grade:
            content = 0.5 * content + 0.5 * (grade["score"] * 10)
        overall = clip(0.8 * content + 0.2 * fluency)

        if grade and grade["feedback"]:
            notes = grade["feedback"]
        elif missing:
            notes = "Key points to cover: " + ", ".join(missing[:5]) + "."
        else:
            notes = "Covers the key points well."
        return {
            "question": question, "answer": answer, "topic": entry.topic,
            "relevance": relevance, "keyword": keyword, "fluency": fluency, "overall": overall,
            "modelScore": round(grade["score"], 1) if grade else None,
            "idealAnswer": entry.ideal_answer, "coveredKeywords": covered, "missingKeywords": missing,
            "notes": notes,
        }

    # --- whole session ------------------------------------------------------
    def score_session(self, subject, items, candidate_ids, use_model=True):
        per = [
            self.score_item(subject, it["question"], it.get("answer", ""), it.get("duration_sec"),
                            candidate_ids, use_model)
            for it in items
        ]
        answered = [p for p in per if p["answer"]]
        base = answered or per

        def avg(key, lst):
            return clip(sum(p[key] for p in lst) / len(lst)) if lst else 0

        summary = {
            "relevanceScore": avg("relevance", base),
            "keywordScore": avg("keyword", base),
            "fluencyScore": avg("fluency", base),
            "overallScore": avg("overall", per),  # unanswered count as 0
        }

        topics: dict = {}
        for p in answered:
            if p.get("topic"):
                topics.setdefault(p["topic"], []).append(p["overall"])
        topic_avg = {t: sum(v) / len(v) for t, v in topics.items()}
        weak = [f"{t}" for t, v in topic_avg.items() if v < 60]
        strengths = [t for t, v in topic_avg.items() if v >= 75]
        if summary["keywordScore"] < 50:
            weak.append("Technical vocabulary / key concepts")
        if summary["relevanceScore"] < 50:
            weak.append("Answer relevance and depth")
        if summary["fluencyScore"] < 60:
            weak.append("Fluency (pace and filler words)")
        if any(not p["answer"] for p in per):
            weak.append("Unanswered questions")

        model_used = any(p.get("modelScore") is not None for p in per)
        return {**summary, "perQuestion": per, "weakAreas": weak, "strengths": strengths,
                "engine": "model-service", "modelUsed": model_used}
