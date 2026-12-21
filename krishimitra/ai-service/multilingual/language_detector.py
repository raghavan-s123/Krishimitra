"""
language_detector.py
======================
Module: Multilingual Query Interface / Voice Query Assistant
("BERT is used to get the context of what the user is speaking" - paper's
module table).

We use a BERT-family transformer model (XLM-RoBERTa, part of the same
encoder-model family as BERT, fine-tuned specifically for language
identification) to detect which language the farmer typed or spoke in
(English, Tamil, Telugu, or others). This lets the multilingual pipeline
decide whether translation is needed before the query reaches the RAG
chatbot.

Model used: papluca/xlm-roberta-base-language-detection (HuggingFace)
- Downloads automatically the first time you run the app (~1.1 GB, cached
  afterwards in ~/.cache/huggingface).
"""

from functools import lru_cache
from transformers import pipeline

MODEL_NAME = "papluca/xlm-roberta-base-language-detection"

# Maps the model's ISO codes to the friendly language names used elsewhere
# in this project (matches the languages supported by the paper: Tamil,
# Telugu, English).
SUPPORTED_LANGUAGES = {
    "en": "English",
    "ta": "Tamil",
    "te": "Telugu",
    "hi": "Hindi",
}


@lru_cache(maxsize=1)
def _get_pipeline():
    """Loads the BERT-family language detection model once and reuses it
    for every request (loading it fresh each time would be very slow)."""
    return pipeline("text-classification", model=MODEL_NAME)



def detect_language(text: str) -> dict:
    """
    Detect language using Unicode script first, then the ML model.
    """

    if not text or not text.strip():
        return {"code": "en", "name": "English", "confidence": 0.0}

    # Count Tamil and Telugu characters.
    tamil_count = sum(1 for ch in text if "\u0B80" <= ch <= "\u0BFF")
    telugu_count = sum(1 for ch in text if "\u0C00" <= ch <= "\u0C7F")

    # Detect languages with dedicated scripts.
    if tamil_count > 0 and tamil_count >= telugu_count:
        return {"code": "ta", "name": "Tamil", "confidence": 0.99}

    if telugu_count > 0:
        return {"code": "te", "name": "Telugu", "confidence": 0.99}

    # Fall back to the language detection model.
    classifier = _get_pipeline()
    result = classifier(text[:512])[0]

    label = result["label"].replace("__label__", "").strip()

    # The model may return language names rather than ISO codes.
    name_to_code = {
        "English": "en",
        "Tamil": "ta",
        "Telugu": "te",
        "Hindi": "hi",
    }

    code = name_to_code.get(label, label.lower())

    return {
        "code": code,
        "name": SUPPORTED_LANGUAGES.get(code, label),
        "confidence": round(float(result["score"]), 3),
    }
