# Brain.ai

Standalone brain-MRI analysis prototype with a browser frontend and Flask API. The backend sends the uploaded MRI and patient context to OpenRouter and returns a structured response. Its prompts include India-oriented medical context and language guidance.

This is an educational prototype, not a diagnostic device. AI output must not be used as a medical diagnosis or for treatment decisions.

## Prerequisites

- Python 3 and pip.
- An OpenRouter API key configured on the backend server.

## Start the backend

From the repository root:

```bash
cd Brain.ai/backend
python -m venv .venv
# Activate: source .venv/bin/activate (macOS/Linux)
#            .venv\Scripts\activate (Windows)
pip install -r requirements.txt
cp .env.example .env
# Set OPENROUTER_API_KEY in .env
python app.py
```

The Flask API listens on port 5000. Do not run another prototype backend on that port at the same time.

## Serve the frontend

In a second terminal from the repository root:

```bash
python -m http.server 3000 --directory Brain.ai/frontend
```

Open `http://localhost:3000/`. The page calls the local Flask API; keep the backend running while using it.

## Smoke check

`backend/test_openrouter.py` makes a live request to OpenRouter and is not an offline unit test. Run it from `Brain.ai/backend` only when network access and provider quota are available:

```bash
python test_openrouter.py
```
