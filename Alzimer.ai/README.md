# Alzimer.ai

Standalone brain-MRI analysis prototype. The HTML frontend collects an uploaded image and patient context; the Flask backend sends the image to OpenRouter and returns a structured report. The backend also provides `GET /api/health`.

This is an educational prototype, not a diagnostic device. AI output must not be used as a medical diagnosis or for treatment decisions.

## Prerequisites

- Python 3 and pip.
- An OpenRouter API key configured on the backend server.

## Start the backend

From the repository root:

```bash
cd Alzimer.ai/backend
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
python -m http.server 3000 --directory Alzimer.ai/frontend
```

Open `http://localhost:3000/`. The page calls the local Flask API; keep the backend running while using it.

## Smoke check

`backend/test_openrouter.py` makes a live request to OpenRouter and is not an offline unit test. Run it from `Alzimer.ai/backend` only when network access and provider quota are available:

```bash
python test_openrouter.py
```
