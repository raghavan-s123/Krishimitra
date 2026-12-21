
"""
Groq-based multilingual translation module for KrishiMitra.

Supports English, Tamil, Telugu and Hindi.
Uses the configured Groq model for translation.
"""

import os
from pathlib import Path

from dotenv import load_dotenv
from groq import Groq


# Load the .env file from the ai-service directory.
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

LANGUAGE_CODES = {
    "english": "en",
    "tamil": "ta",
    "telugu": "te",
    "hindi": "hi",
}

LANGUAGE_NAMES = {
    "en": "English",
    "ta": "Tamil",
    "te": "Telugu",
    "hi": "Hindi",
}

_groq_client = None


def _resolve_code(language: str) -> str:
    if not language:
        return "en"

    language = language.strip().lower()
    return LANGUAGE_CODES.get(language, language)


def _get_groq_client():
    global _groq_client

    if _groq_client is None:
        api_key = os.getenv("GROQ_API_KEY")

        if not api_key:
            raise RuntimeError("GROQ_API_KEY is not configured.")

        _groq_client = Groq(api_key=api_key)

    return _groq_client


def _translate(text: str, source: str, target: str) -> str:
    """Translate text using the configured Groq model."""

    client = _get_groq_client()
    model = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

    response = client.chat.completions.create(
        model=model,
        messages=[
            {
                "role": "system",
                "content": (
                    f"You are a professional agricultural-domain translator. "
                    f"Translate the given text from {source} into {target}. "
                    "Preserve its original meaning, agricultural terminology, "
                    "quantities and units. Do not add explanations or advice. "
                    "Return only the translated text."
                ),
            },
            {
                "role": "user",
                "content": text,
            },
        ],
        max_completion_tokens=500,
        reasoning_effort="low",
    )

    translated = response.choices[0].message.content

    if not translated or not translated.strip():
        raise RuntimeError("Groq returned an empty translation.")

    return translated.strip()


def translate_to_english(text: str, source_language: str) -> str:
    """Translate a farmer's question into English for RAG retrieval."""

    if not text or not text.strip():
        return text

    source_code = _resolve_code(source_language)

    if source_code == "en":
        return text

    source_name = LANGUAGE_NAMES.get(source_code, source_code)

    try:
        translated = _translate(text, source_name, "English")
        print(f"[translator] Query translated: {source_name} -> English")
        return translated

    except Exception as e:
        raise RuntimeError(
            f"Could not translate the farmer's question "
            f"from {source_name} into English."
        ) from e


def translate_from_english(text: str, target_language: str) -> str:
    """Translate the generated English answer into the farmer's language."""

    if not text or not text.strip():
        return text

    target_code = _resolve_code(target_language)

    if target_code == "en":
        return text

    target_name = LANGUAGE_NAMES.get(target_code, target_code)

    try:
        translated = _translate(text, "English", target_name)
        print(f"[translator] Answer translated: English -> {target_name}")
        return translated

    except Exception as e:
        print(f"[translator] Answer translation failed: {e}")
        return text
