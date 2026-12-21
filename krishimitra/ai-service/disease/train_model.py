"""Train KrishiVision EfficientNetB0 on the prepared six-crop dataset.

Expected layout:
  dataset_prep_pack/processed/
    train/<Crop__Class>/*.jpg
    val/<Crop__Class>/*.jpg
    test/<Crop__Class>/*.jpg

The independent test split is deliberately

 NOT loaded or used here.
Run from the ai-service directory:
  python disease/train_model.py

Optional environment variables:
  KM_DATASET_DIR       Path to processed dataset
  KM_BATCH_SIZE        Default 16
  KM_HEAD_EPOCHS       Default 12
  KM_FINE_EPOCHS       Default 8
  KM_MAX_CLASS_WEIGHT  Default 5.0
"""

import json
import os
from pathlib import Path

import tensorflow as tf
from tensorflow.keras import layers
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.callbacks import (
    EarlyStopping,
    ModelCheckpoint,
    ReduceLROnPlateau,
)
from tensorflow.keras.utils import image_dataset_from_directory


BASE = Path(__file__).resolve().parent
AI_SERVICE = BASE.parent
DEFAULT_DATASET = AI_SERVICE / "dataset_prep_pack" / "processed"
DATASET = Path(os.getenv("KM_DATASET_DIR", str(DEFAULT_DATASET))).resolve()

MODEL_OUT = BASE / "krishivision_efficientnetb0.keras"
CLASSES_OUT = BASE / "class_names.json"
HISTORY_OUT = BASE / "training_history.json"

IMG_SIZE = (224, 224)
BATCH = int(os.getenv("KM_BATCH_SIZE", "16"))
SEED = 42
EPOCHS_HEAD = int(os.getenv("KM_HEAD_EPOCHS", "12"))
EPOCHS_FINE = int(os.getenv("KM_FINE_EPOCHS", "8"))
MAX_CLASS_WEIGHT = float(os.getenv("KM_MAX_CLASS_WEIGHT", "5.0"))

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def count_images(directory: Path) -> dict[str, int]:
    """Count supported images in each immediate class directory."""
    counts = {}
    for class_dir in sorted(p for p in directory.iterdir() if p.is_dir()):
        counts[class_dir.name] = sum(
            1 for p in class_dir.rglob("*")
            if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
        )
    return counts


def validate_dataset() -> tuple[list[str], dict[str, int]]:
    if not DATASET.is_dir():
        raise SystemExit(f"Processed dataset folder not found: {DATASET}")

    train_dir = DATASET / "train"
    val_dir = DATASET / "val"
    test_dir = DATASET / "test"

    for directory in (train_dir, val_dir, test_dir):
        if not directory.is_dir():
            raise SystemExit(f"Required split folder is missing: {directory}")

    train_counts = count_images(train_dir)
    val_counts = count_images(val_dir)
    test_counts = count_images(test_dir)

    classes = sorted(name for name, count in train_counts.items() if count > 0)
    if len(classes) < 2:
        raise SystemExit("At least two non-empty training classes are required.")

    for split_name, counts in (("validation", val_counts), ("test", test_counts)):
        missing = [name for name in classes if counts.get(name, 0) == 0]
        extra = [name for name, count in counts.items() if count > 0 and name not in classes]
        if missing or extra:
            raise SystemExit(
                f"{split_name} classes do not match training classes.\n"
                f"Missing: {missing}\nUnexpected: {extra}"
            )

    print(f"Dataset: {DATASET}")
    print(f"Number of classes: {len(classes)}")
    print("\nImages per class:")
    for name in classes:
        print(
            f"  {name:42s} "
            f"train={train_counts[name]:5d} "
            f"val={val_counts[name]:4d} "
            f"test={test_counts[name]:4d}"
        )

    return classes, train_counts


def make_class_weights(classes: list[str], counts: dict[str, int]) -> dict[int, float]:
    """Use capped inverse-frequency weights to moderate class imbalance."""
    total = sum(counts[name] for name in classes)
    raw = {
        index: min(
            MAX_CLASS_WEIGHT,
            total / (len(classes) * counts[name])
        )
        for index, name in enumerate(classes)
    }

    # Normalize so the average class weight is approximately 1.
    average = sum(raw.values()) / len(raw)
    return {index: weight / average for index, weight in raw.items()}


def load_split(directory: Path, classes: list[str], *, shuffle: bool):
    return image_dataset_from_directory(
        directory,
        class_names=classes,
        labels="inferred",
        label_mode="int",
        image_size=IMG_SIZE,
        batch_size=BATCH,
        shuffle=shuffle,
        seed=SEED,
    )


def build_model(class_count: int):
    # EfficientNetB0 includes input rescaling; images remain in [0, 255].
    backbone = EfficientNetB0(
        include_top=False,
        weights="imagenet",
        input_shape=IMG_SIZE + (3,),
    )
    backbone.trainable = False

    inputs = layers.Input(shape=IMG_SIZE + (3,), name="leaf_image")
    x = layers.RandomFlip("horizontal")(inputs)
    x = layers.RandomRotation(0.08)(x)
    x = layers.RandomZoom(0.12)(x)
    x = backbone(x, training=False)
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.35)(x)
    x = layers.Dense(256, activation="relu")(x)
    x = layers.Dropout(0.25)(x)
    outputs = layers.Dense(
        class_count, activation="softmax", name="disease_probabilities"
    )(x)

    model = tf.keras.Model(inputs, outputs, name="KrishiVision_EfficientNetB0")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=[
            "accuracy",
            tf.keras.metrics.SparseTopKCategoricalAccuracy(
                k=min(3, class_count), name="top3_accuracy"
            ),
        ],
    )
    return model, backbone


def combine_history(existing: dict, phase: str, history) -> dict:
    for metric, values in history.history.items():
        existing.setdefault(metric, {})
        existing[metric][phase] = [float(value) for value in values]
    return existing


def main():
    if BATCH < 1:
        raise SystemExit("KM_BATCH_SIZE must be at least 1.")

    classes, train_counts = validate_dataset()

    # Persist the exact output-index mapping used by the model.
    CLASSES_OUT.write_text(
        json.dumps(classes, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    train_ds = load_split(DATASET / "train", classes, shuffle=True)
    val_ds = load_split(DATASET / "val", classes, shuffle=False)

    # Avoid .cache(): decoded 224x224 images can consume several GB of RAM.
    autotune = tf.data.AUTOTUNE
    train_ds = train_ds.prefetch(autotune)
    val_ds = val_ds.prefetch(autotune)

    class_weights = make_class_weights(classes, train_counts)
    print("\nClass weights (capped and normalized):")
    for index, name in enumerate(classes):
        print(f"  {name}: {class_weights[index]:.3f}")

    model, backbone = build_model(len(classes))

    callbacks = [
        EarlyStopping(
            monitor="val_loss",
            patience=4,
            restore_best_weights=True,
            verbose=1,
        ),
        ReduceLROnPlateau(
            monitor="val_loss",
            factor=0.25,
            patience=2,
            min_lr=1e-6,
            verbose=1,
        ),
        ModelCheckpoint(
            str(MODEL_OUT),
            monitor="val_loss",
            save_best_only=True,
            verbose=1,
        ),
    ]

    all_history = {}
    print(f"\nStarting head training for up to {EPOCHS_HEAD} epochs.")
    head_history = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=EPOCHS_HEAD,
        callbacks=callbacks,
        class_weight=class_weights,
    )
    all_history = combine_history(all_history, "head", head_history)

    print("\nStarting fine-tuning of the upper EfficientNetB0 layers.")
    backbone.trainable = True
    for layer in backbone.layers[:-35]:
        layer.trainable = False
    for layer in backbone.layers:
        if isinstance(layer, layers.BatchNormalization):
            layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(1e-5),
        loss="sparse_categorical_crossentropy",
        metrics=[
            "accuracy",
            tf.keras.metrics.SparseTopKCategoricalAccuracy(
                k=min(3, len(classes)), name="top3_accuracy"
            ),
        ],
    )

    fine_history = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=EPOCHS_FINE,
        callbacks=callbacks,
        class_weight=class_weights,
    )
    all_history = combine_history(all_history, "fine_tuning", fine_history)

    # ModelCheckpoint stores the best validation-loss model. Load it before
    # final save so the saved model is not merely the last epoch's weights.
    if MODEL_OUT.exists():
        best_model = tf.keras.models.load_model(MODEL_OUT)
        best_model.save(MODEL_OUT)
        del best_model
    else:
        model.save(MODEL_OUT)

    HISTORY_OUT.write_text(
        json.dumps(all_history, indent=2),
        encoding="utf-8",
    )

    print("\nTraining complete.")
    print(f"Saved model: {MODEL_OUT}")
    print(f"Saved class mapping: {CLASSES_OUT}")
    print(f"Saved training history: {HISTORY_OUT}")
    print("\nThe test split was not used. Evaluate it separately after training.")


if __name__ == "__main__":
    main()
