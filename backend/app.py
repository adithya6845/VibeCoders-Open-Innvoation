import json
import os

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from openai import OpenAI

load_dotenv()

api_key = os.getenv("OPENROUTER_API_KEY")
if not api_key:
    raise RuntimeError("Set OPENROUTER_API_KEY in the environment or backend/.env before starting the API.")

app = Flask(__name__)
CORS(app)

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=api_key,
)

PROMPTS = {
    "brain": """You are an AI assistant that reviews brain MRI images for an educational prototype. Do not claim to diagnose disease. Return only valid JSON with these keys: risk_level (Low, Moderate, or High), confidence, summary, imaging_findings, biomarkers (array), and next_steps (array). State uncertainty and recommend review by a qualified clinician.""",
    "skin": """You are an AI assistant that reviews skin lesion images for an educational prototype. Do not claim to diagnose disease. Return only valid JSON with these keys: risk_level (Low, Moderate, or High), confidence, summary, abcde_analysis, findings (array), and next_steps (array). State uncertainty and recommend review by a qualified clinician.""",
}


@app.route("/api/analyze", methods=["POST"])
def analyze():
    try:
        data = request.get_json(silent=True) or {}
        mode = data.get("mode", "brain")
        if mode not in PROMPTS:
            return jsonify({"error": "mode must be 'brain' or 'skin'"}), 400

        image_base64 = data.get("image")
        if not image_base64:
            return jsonify({"error": "No image provided"}), 400

        media_type = data.get("media_type", "image/jpeg")
        patient = data.get("patient") or {}
        if not isinstance(patient, dict):
            return jsonify({"error": "patient must be an object"}), 400

        if mode == "brain":
            context = (
                f"Patient age: {patient.get('age', 'Not provided')}\n"
                f"Biological sex: {patient.get('sex', 'Not provided')}\n"
                f"Clinical notes: {patient.get('symptoms', 'None provided')}"
            )
            request_text = f"Review this brain MRI image.\n\n{context}"
        else:
            context = (
                f"Lesion location: {patient.get('location', 'Not provided')}\n"
                f"Patient notes: {patient.get('symptoms', 'None provided')}"
            )
            request_text = f"Review this skin lesion image using the ABCDE criteria.\n\n{context}"

        response = client.chat.completions.create(
            model="openai/gpt-4o-mini",
            max_tokens=1500,
            messages=[
                {"role": "system", "content": PROMPTS[mode]},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": request_text},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:{media_type};base64,{image_base64}"},
                        },
                    ],
                },
            ],
            response_format={"type": "json_object"},
        )

        report = json.loads(response.choices[0].message.content.strip())
        return jsonify({"success": True, "report": report})

    except Exception as error:
        app.logger.exception("Image analysis request failed")
        return jsonify({"error": str(error)}), 500


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model": "openai/gpt-4o-mini via OpenRouter"})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
