# KrishiMitra AI model strategy

## Components
1. **KrishiVision**: EfficientNetB0 transfer-learning baseline for Tamil Nadu crop disease classes. Model weights are trained by the team from reviewed data; no random/demo prediction is returned when weights are missing.
2. **Multilingual RAG**: FAISS with `intfloat/multilingual-e5-small` embeddings, enabling English/Tamil/Telugu retrieval. Prefixes `query:` and `passage:` are used consistently. Build the index again after changing embeddings.
3. **KrishiGPT adapter**: optional LoRA fine-tuning pipeline targeting `Qwen/Qwen2.5-1.5B-Instruct`. It requires a reviewed, licensed, multilingual instruction dataset. This is an adapter fine-tune, not training a foundation model from scratch.

## Local-first workflow
- Keep the React/Spring Boot/MySQL application local.
- Build and validate the RAG index on the laptop if memory permits.
- Run EfficientNet inference on CPU for functional tests; use a CUDA cloud GPU for training if local TensorFlow/PyTorch hardware is constrained.
- Fine-tune the 1.5B model on a CUDA GPU for practical iteration. A laptop CPU run is only a smoke test and should not be treated as a production training run.

## Fine-tuning dataset contract
One JSON object per line in `ai-service/data/sft/agri_instructions.jsonl`: `instruction`, optional `input`, `output`. Maintain a separate manifest with provenance, licences, language, reviewer, crop/topic and split. Split by source/farm and hold out expert-written evaluation questions. Never train on private farmer conversations without informed consent and an approved data policy.

## Deployment boundary
Do not route production requests to the fine-tuned adapter until it has passed multilingual factuality, retrieval-grounding, safety and latency evaluation. Keep the current provider-backed chat path as a temporary fallback, clearly configured by environment.
