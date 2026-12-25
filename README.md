# VibeCoders Open Innovation

This repository contains several related medical-assistance prototypes, not one unified application. Each directory has its own entry point and dependencies; run only the services needed for the prototype you are exploring.

## Projects in this repository

| Path | What is implemented | Main entry points |
| --- | --- | --- |
| `frontend/` + `backend/` | Browser UI for brain MRI and skin-lesion image review. The static page submits images and patient context to a Flask API, which calls OpenRouter from the server. | `frontend/index.html`, `backend/app.py` |
| `app.py` + `medical_ai_service.py` | FastAPI text-chat endpoint (`POST /api/chat`) using an OpenRouter model with a fallback model. | `app.py` |
| `Alzimer.ai/` | Standalone brain-MRI analysis prototype with its own HTML frontend and Flask backend. | `Alzimer.ai/frontend/index.html`, `Alzimer.ai/backend/app.py` |
| `Brain.ai/` | Separate brain-MRI prototype with its own HTML frontend and Flask backend. | `Brain.ai/frontend/index.html`, `Brain.ai/backend/app.py` |
| `medhelp/` | Vite/TypeScript interface with a Three.js first-aid viewer, CPR and bleeding demonstrations, a symptom chatbot with a local fallback, and brain/skin image-review screens. Chat uses the FastAPI service; image review uses the root Flask backend. | `medhelp/index.html`, `medhelp/doctor.html`, `medhelp/src/main.ts` |

The MRI and skin-review responses are AI-generated prototype output, not medical diagnoses or validated clinical findings. Do not use these applications to make care decisions.

## Prerequisites

- Python 3 and `pip` for the Flask and FastAPI services.
- Node.js and npm for the static root site and the Vite `medhelp` app.
- An OpenRouter API key for model-backed requests. Keep it in a local environment file or process environment; never place it in browser code.

## Run the root image-review UI

In one terminal, install and start the Flask image API:

```bash
cd backend
python -m venv .venv
# Activate: source .venv/bin/activate (macOS/Linux)
#            .venv\Scripts\activate (Windows)
pip install -r requirements.txt
cp .env.example .env
# Set OPENROUTER_API_KEY in backend/.env
python app.py
```

The API listens on `http://127.0.0.1:5000` and exposes `GET /api/health` and `POST /api/analyze`. The analysis request accepts `mode` (`brain` or `skin`), a base64 image, its media type, and the relevant patient context.

In another terminal at the repository root, serve the browser page:

```bash
npm install
npm start
```

Open `http://localhost:3000/frontend/`. The server-side API key is not sent to the browser.

## Run the FastAPI chat service

From the repository root, create and activate a virtual environment, then install the service dependencies and configure the key:

```bash
python -m venv .venv
# Activate: source .venv/bin/activate (macOS/Linux)
#            .venv\Scripts\activate (Windows)
pip install fastapi uvicorn openai python-dotenv
cp .env.example .env
# Set OPENROUTER_API_KEY in the repository-root .env
uvicorn app:app --reload --port 8000
```

The chat endpoint is `POST http://127.0.0.1:8000/api/chat` with JSON shaped as `{"user_message": "..."}`. The `medhelp` chatbot uses this local endpoint and falls back to its bundled symptom guide when the API is unavailable.

## Run `medhelp`

```bash
cd medhelp
npm ci
npm run dev
```

For model-backed chat, start the FastAPI service above. For brain/skin image review, also start the root Flask image API. The frontend is configured for those local services on ports 8000 and 5000 respectively.

To check the TypeScript/Vite production build:

```bash
cd medhelp
npm run build
```

## Run either standalone MRI prototype

`Alzimer.ai` and `Brain.ai` each have their own backend dependencies and `.env.example`. Start one backend at a time because both use port 5000:

```bash
cd Alzimer.ai/backend   # or Brain.ai/backend
python -m venv .venv
# Activate the environment, then:
pip install -r requirements.txt
cp .env.example .env
# Set OPENROUTER_API_KEY in that backend/.env
python app.py
```

In a second terminal from the repository root, serve its corresponding frontend, for example:

```bash
python -m http.server 3000 --directory Alzimer.ai/frontend
```

Then open `http://localhost:3000/`. Replace `Alzimer.ai` with `Brain.ai` to serve the other page. The frontends call the backend on port 5000.

## Tests and smoke checks

There is no repository-wide automated Python test suite. `medhelp` provides a TypeScript/Vite build check (`npm run build`). The `test_openrouter.py` scripts and `medhelp/test_api.js` / `medhelp/test_api.mjs` are external API smoke checks, not offline tests; they require `OPENROUTER_API_KEY`, network access, and may consume provider quota. Run them only when that external request is intended. No automated call to the model is needed to build the frontend.

## Credentials and local configuration

The code reads `OPENROUTER_API_KEY` on the server. Copy the relevant `.env.example` to `.env`, set the value locally, and do not commit the resulting `.env` file. Any credentials previously committed to source or Git history should be revoked and replaced; this quality pass does not rewrite Git history.
