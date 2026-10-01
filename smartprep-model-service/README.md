# SmartPrep model service

FastAPI service wrapping the merged fine-tuned FLAN-T5 (`../smart_prep_Model`) and the DBMS question bank (`data/smartprep_dbms_dataset.csv`, 1,793 questions).

```bash
cd smartprep-model-service
python -m venv venv && venv\Scripts\activate      # optional
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

Check http://localhost:8000/health (`model.state`: loading -> loaded) and http://localhost:8000/docs.
The Node backend finds it via `MODEL_SERVICE_URL` (default `http://localhost:8000`); if the service is down it falls back to GPT-4o questions and the JS scorer.

Endpoints: `GET /health`, `GET /topics`, `POST /questions`, `POST /score`, `POST /generate`.
Prompt formats live in `prompts.json` and must match the model's training format. Config: see `.env.example`.
