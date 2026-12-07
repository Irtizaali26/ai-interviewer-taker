# SmartPrep model service — CPU image. Runs locally (docker compose) and as a
# Hugging Face Docker Space (which expects port 7860 and a non-root user).
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=7860 \
    HF_HOME=/home/user/.cache/huggingface

RUN useradd -m -u 1000 user
WORKDIR /home/user/app

# CPU-only torch keeps the image ~1.5 GB smaller than the default CUDA build.
COPY requirements.txt .
RUN pip install --index-url https://download.pytorch.org/whl/cpu "torch>=2.2" \
 && pip install -r requirements.txt

COPY --chown=user app ./app
COPY --chown=user data ./data
COPY --chown=user prompts.json .

USER user

# Weights come from MODEL_DIR (mounted volume) or MODEL_REPO (Hugging Face Hub).
EXPOSE 7860
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
