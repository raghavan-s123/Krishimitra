"""Optional LoRA fine-tuning entry point for KrishiMitra's multilingual assistant.

Prepare JSONL at data/sft/agri_instructions.jsonl. Each line: {"instruction":...,
"input":..., "output":...}. Include reviewed English/Tamil/Telugu examples and
source/licence metadata in the accompanying dataset manifest. Run on a CUDA GPU
for practical training; CPU mode is intended only for smoke tests.

Install optional packages from requirements-training.txt, then:
  python model_training/train_lora.py
"""
import json, os
from pathlib import Path
import torch
from datasets import Dataset
from transformers import AutoTokenizer, AutoModelForCausalLM, TrainingArguments, Trainer, DataCollatorForLanguageModeling
from peft import LoraConfig, get_peft_model, TaskType

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "sft" / "agri_instructions.jsonl"
OUT = ROOT / "models" / "krishimitra-agri-lora"
BASE_MODEL = os.getenv("KM_BASE_MODEL", "Qwen/Qwen2.5-1.5B-Instruct")
MAX_LEN = int(os.getenv("KM_MAX_LENGTH", "768"))

def main():
    if not DATA.exists(): raise SystemExit(f"Training data not found: {DATA}. See docs/AI_MODEL_STRATEGY.md")
    rows=[]
    for line_no, line in enumerate(DATA.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip(): continue
        row=json.loads(line)
        if not all(k in row for k in ("instruction", "output")): raise ValueError(f"Line {line_no} needs instruction and output")
        prompt=f"<|im_start|>system\nYou are KrishiMitra, a cautious agricultural assistant. Prefer evidence-backed advice and ask for missing farm context.\n<|im_end|>\n<|im_start|>user\n{row['instruction']}\n{row.get('input','')}\n<|im_end|>\n<|im_start|>assistant\n{row['output']}\n<|im_end|>"
        rows.append({"text":prompt})
    if len(rows)<100: print("WARNING: fewer than 100 examples; this is a pipeline smoke test, not a useful fine-tune.")
    tokenizer=AutoTokenizer.from_pretrained(BASE_MODEL, trust_remote_code=False)
    if tokenizer.pad_token is None: tokenizer.pad_token=tokenizer.eos_token
    model=AutoModelForCausalLM.from_pretrained(BASE_MODEL, torch_dtype=torch.float16 if torch.cuda.is_available() else torch.float32, device_map="auto" if torch.cuda.is_available() else None)
    model=get_peft_model(model, LoraConfig(task_type=TaskType.CAUSAL_LM, r=16, lora_alpha=32, lora_dropout=0.05, target_modules=["q_proj","k_proj","v_proj","o_proj"]))
    ds=Dataset.from_list(rows)
    def tokenize(batch): return tokenizer(batch["text"], truncation=True, max_length=MAX_LEN)
    tokenized=ds.map(tokenize, batched=True, remove_columns=["text"])
    args=TrainingArguments(output_dir=str(OUT), num_train_epochs=float(os.getenv("KM_EPOCHS","2")), per_device_train_batch_size=1, gradient_accumulation_steps=8, learning_rate=2e-4, logging_steps=10, save_strategy="epoch", fp16=torch.cuda.is_available(), report_to="none", gradient_checkpointing=torch.cuda.is_available())
    trainer=Trainer(model=model, args=args, train_dataset=tokenized, data_collator=DataCollatorForLanguageModeling(tokenizer=tokenizer, mlm=False))
    trainer.train(); model.save_pretrained(OUT); tokenizer.save_pretrained(OUT)
    print(f"Saved LoRA adapter to {OUT}. Evaluate on a held-out, expert-reviewed multilingual test set before deployment.")
if __name__ == "__main__": main()
