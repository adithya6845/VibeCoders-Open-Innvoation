import os
import time

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
if not OPENROUTER_API_KEY:
    raise RuntimeError("Set OPENROUTER_API_KEY in the environment or repository-root .env before starting the API.")

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=OPENROUTER_API_KEY,
)

PRIMARY_MODEL = "google/gemini-2.0-flash-lite-preview-02-05:free"
FALLBACK_MODEL = "google/gemini-flash-1.5:free"

SYSTEM_INSTRUCTION = """You are a factual medical information assistant for the MedHelp platform.

Guidelines:
- Focus on medical topics and say when a question is outside that scope.
- Use concise bullet points.
- For emergencies, recommend local emergency services and prompt users to seek immediate help.
- Reply in Hindi when the user writes in Hindi or Hinglish.
- Do not present your answer as a medical diagnosis or as a substitute for a clinician.
"""


def query_medical_ai(user_prompt):
    """Query OpenRouter with bounded retries and a fallback model."""
    models_to_try = [PRIMARY_MODEL, FALLBACK_MODEL]

    for model_id in models_to_try:
        for attempt in range(3):
            try:
                response = client.chat.completions.create(
                    model=model_id,
                    messages=[
                        {"role": "system", "content": SYSTEM_INSTRUCTION},
                        {"role": "user", "content": user_prompt},
                    ],
                    temperature=0.0,
                    extra_headers={
                        "HTTP-Referer": "https://medhelp.ai",
                        "X-Title": "MedHelp AI",
                    },
                )
                return response.choices[0].message.content
            except Exception as error:
                error_msg = str(error)
                print(f"Error with model {model_id} (attempt {attempt + 1}): {error_msg}")
                retryable = "429" in error_msg or "503" in error_msg or "rate limit" in error_msg.lower()
                if retryable and attempt < 2:
                    time.sleep(2 ** attempt)
                    continue
                break

    return "All models failed. Check the OpenRouter configuration or try again later."


if __name__ == "__main__":
    test_prompt = "I have a fracture on my right leg and severe pain."
    print("Asking:", test_prompt)
    print("-" * 40)
    print(query_medical_ai(test_prompt))
