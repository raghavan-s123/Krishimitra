# KrishiMitra 8-Crop Dataset Preparation Pack

This is a preparation pack, NOT a merged image dataset. It contains source links, a folder-layout guide, and a script to consolidate images after you download and manually verify the source archives.

Target crops: Rice, Tomato, Banana, Cotton, Chilli, Brinjal, Coconut, Sugarcane.

## Required input layout
Place manually reviewed images under `raw/<Crop>/<Condition>/image.ext`, for example:
`raw/Rice/Healthy/a.jpg`
`raw/Rice/Brown_Spot/b.jpg`
`raw/Tomato/Early_Blight/c.jpg`

Use only leaf images for this leaf classifier. Do not mix fruit or stalk images.
Do not guess labels. Read each dataset's README and retain its required attribution.
Coconut candidate currently lists five disease classes but no healthy class.
The Tamil Nadu multi-crop dataset uses YOLO annotations; inspect its class mapping before placing images into folders.

## Run from ai-service/
1. Extract this ZIP into `ai-service/dataset_prep_pack/`.
2. Download/extract source archives into `ai-service/dataset_prep_pack/raw/`.
3. Sort verified images into `raw/<Crop>/<Condition>/`.
4. Run:
`python dataset_prep_pack/prepare_dataset.py --input dataset_prep_pack/raw --output disease/dataset`

The script copies supported images, skips exact duplicate files using SHA-256, and writes `disease/dataset_manifest.csv`.
It does NOT remove near-duplicates or create train/validation/test splits. Do those before training to prevent leakage.
