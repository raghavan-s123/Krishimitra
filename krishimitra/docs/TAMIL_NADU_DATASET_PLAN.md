# KrishiVision: Tamil Nadu crop dataset plan

## Scope
The first release should prioritize crop classes relevant to Tamil Nadu. Proposed candidates for the first verified dataset are paddy/rice, tomato, banana, cotton, chilli, brinjal, coconut and sugarcane. These are candidate crops, not claims that the supplied archive already contains labelled images.

## Class design
For each crop, include healthy leaves and only diseases for which labels can be verified by an agricultural expert or a trustworthy dataset source. Start with a small, defensible set rather than many weakly labelled classes. Record crop, disease, language/local name, source URL, licence, collection date, geography, label reviewer and split group in a dataset manifest.

## Data quality
- Remove duplicates and near-duplicates.
- Keep all photos from the same plant, farm or capture session in one split.
- Include real field images across lighting, backgrounds, growth stages and phone cameras.
- Include non-leaf/poor-quality examples for a separate image-quality gate in a later iteration.
- Do not use synthetic or web-scraped images without checking usage rights and labels.

## Training
`disease/train_model.py` uses EfficientNetB0 transfer learning, augmentation, a frozen-head stage and a fine-tuning stage. Input pixels are kept in the expected 0-255 range for Keras EfficientNet preprocessing. The script writes the class mapping and model.

## Evaluation gate
Report per-class precision, recall, F1, macro-F1, confusion matrix, calibration, inference latency and an unseen-farm test. Do not publish a single accuracy number without class balance and split details. Establish a minimum confidence threshold using validation calibration; below threshold, abstain and refer to an expert. An image classifier is a screening aid, not a definitive diagnosis or pesticide prescription.
