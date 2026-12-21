"""KrishiVision inference. Never fabricate a prediction when weights are absent."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, UnidentifiedImageError

BASE = Path(__file__).resolve().parent
MODEL_PATH = BASE / "krishivision_efficientnetb0.keras"
CLASS_PATH = BASE / "class_names.json"
IMG_SIZE = (224, 224)
_model = None
_classes = None

TREATMENT = {
    "healthy": "No disease pattern was detected. Continue field monitoring and follow local agronomic practices.",
    "brown_spot": "Remove heavily affected residue where practical, avoid plant stress, and confirm nutrient status with a soil test. Seek local extension advice before fungicide use.",
    "blast": "Use locally recommended resistant varieties and balanced nitrogen. Confirm the diagnosis with an agriculture officer before applying fungicides.",
    "early_blight": "Remove infected lower leaves, avoid prolonged leaf wetness, rotate crops, and seek local advice on registered fungicides.",
    "late_blight": "Isolate affected plants, avoid moving wet foliage, and obtain urgent local agronomist advice; use only locally registered products as directed.",
    "leaf_curl": "Inspect for whiteflies and confirm viral symptoms. Manage vectors using integrated pest management and remove severely infected plants as locally advised.",
}

def _load():
    global _model, _classes
    if _model is None:
        if not MODEL_PATH.exists() or not CLASS_PATH.exists():
            raise RuntimeError("KrishiVision model is not trained yet. Follow ai-service/disease/train_model.py.")
        import tensorflow as tf
        _model = tf.keras.models.load_model(MODEL_PATH)
        _classes = json.loads(CLASS_PATH.read_text(encoding="utf-8"))

def predict_disease(image_path: str) -> dict:
    _load()
    try:
        image = Image.open(image_path).convert("RGB").resize(IMG_SIZE)
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("Uploaded file is not a valid image") from exc
    arr = np.asarray(image, dtype=np.float32)[None, ...]  # EfficientNet preprocessing is inside model
    probs = _model.predict(arr, verbose=0)[0]
    idx = int(np.argmax(probs)); label = _classes[idx]; confidence = float(probs[idx])
    normalized = label.lower().replace("___", "_").replace(" ", "_")
    treatment = next((v for k, v in TREATMENT.items() if k in normalized),
                     "This class needs expert confirmation. Do not apply pesticide solely from this prediction.")
    return {"model": "KrishiVision-EfficientNetB0", "disease": label.replace("___", " - ").replace("_", " "),
            "confidence": round(confidence, 4), "recommendation": treatment,
            "top_predictions": [{"class": _classes[int(i)], "confidence": round(float(probs[int(i)]), 4)}
                                for i in np.argsort(probs)[-3:][::-1]],
            "disclaimer": "AI screening result, not a confirmed diagnosis. Verify with a qualified agricultural expert."}
