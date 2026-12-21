"""Evaluate KrishiVision on the untouched test split. Run from ai-service:
python disease/evaluate_model.py
"""
import json
import os
from pathlib import Path

import numpy as np
import pandas as pd
import tensorflow as tf
from sklearn.metrics import (
    accuracy_score, classification_report, confusion_matrix,
    f1_score, precision_score, recall_score,
)
from tensorflow.keras.utils import image_dataset_from_directory

BASE = Path(__file__).resolve().parent
AI_SERVICE = BASE.parent
TEST_DIR = AI_SERVICE / "dataset_prep_pack" / "processed" / "test"
MODEL_PATH = BASE / "krishivision_efficientnetb0.keras"
CLASS_PATH = BASE / "class_names.json"
OUTPUT_DIR = BASE / "evaluation"
IMG_SIZE = (224, 224)
BATCH_SIZE = int(os.getenv("KM_EVAL_BATCH_SIZE", "16"))


def main():
    for path in (TEST_DIR, MODEL_PATH, CLASS_PATH):
        if not path.exists():
            raise SystemExit(f"Required path not found: {path}")

    classes = json.loads(CLASS_PATH.read_text(encoding="utf-8"))
    if not isinstance(classes, list) or len(classes) < 2:
        raise SystemExit("class_names.json does not contain a valid class list.")

    print(f"Loading test dataset: {TEST_DIR}")
    test_ds = image_dataset_from_directory(
        TEST_DIR,
        class_names=classes,
        labels="inferred",
        label_mode="int",
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        shuffle=False,
    )

    print(f"\nLoading model: {MODEL_PATH}")
    model = tf.keras.models.load_model(MODEL_PATH)

    print("\nRunning predictions on the independent test set...")
    probabilities = model.predict(test_ds, verbose=1)
    y_pred = np.argmax(probabilities, axis=1)
    y_true = np.concatenate([labels.numpy() for _, labels in test_ds], axis=0)

    if len(y_true) != len(y_pred):
        raise RuntimeError(
            f"Prediction/label count mismatch: {len(y_pred)} predictions, "
            f"{len(y_true)} labels."
        )

    accuracy = accuracy_score(y_true, y_pred)
    macro_precision = precision_score(y_true, y_pred, average="macro", zero_division=0)
    macro_recall = recall_score(y_true, y_pred, average="macro", zero_division=0)
    macro_f1 = f1_score(y_true, y_pred, average="macro", zero_division=0)
    weighted_f1 = f1_score(y_true, y_pred, average="weighted", zero_division=0)

    print("\n========== TEST RESULTS ==========")
    print(f"Test images:       {len(y_true)}")
    print(f"Accuracy:          {accuracy:.4f} ({accuracy * 100:.2f}%)")
    print(f"Macro precision:   {macro_precision:.4f}")
    print(f"Macro recall:      {macro_recall:.4f}")
    print(f"Macro F1-score:    {macro_f1:.4f}")
    print(f"Weighted F1-score: {weighted_f1:.4f}")

    print("\n========== PER-CLASS REPORT ==========")
    print(classification_report(
        y_true, y_pred,
        labels=list(range(len(classes))),
        target_names=classes,
        zero_division=0,
    ))

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    report = classification_report(
        y_true, y_pred,
        labels=list(range(len(classes))),
        target_names=classes,
        zero_division=0,
        output_dict=True,
    )
    pd.DataFrame(report).transpose().to_csv(
        OUTPUT_DIR / "classification_report.csv", index=True
    )

    cm = confusion_matrix(y_true, y_pred, labels=list(range(len(classes))))
    pd.DataFrame(cm, index=classes, columns=classes).to_csv(
        OUTPUT_DIR / "confusion_matrix.csv", index=True
    )

    summary = {
        "test_images": int(len(y_true)),
        "class_count": len(classes),
        "accuracy": float(accuracy),
        "macro_precision": float(macro_precision),
        "macro_recall": float(macro_recall),
        "macro_f1": float(macro_f1),
        "weighted_f1": float(weighted_f1),
    }
    (OUTPUT_DIR / "summary.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )

    print(f"\nEvaluation files saved in: {OUTPUT_DIR}")
    print("  classification_report.csv")
    print("  confusion_matrix.csv")
    print("  summary.json")


if __name__ == "__main__":
    main()
