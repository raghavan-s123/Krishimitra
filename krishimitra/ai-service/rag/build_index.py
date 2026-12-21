
"""
Build a FAISS index from KrishiMitra agricultural datasets.
Embeddings are generated in batches to reduce memory usage.
"""

import os
import pandas as pd
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
VECTORSTORE_DIR = os.path.join(BASE_DIR, "vectorstore")

CSV_FILES = [
    os.path.join(DATA_DIR, "knowledge_base.csv"),
    os.path.join(DATA_DIR, "kcc_cleaned.csv"),
    os.path.join(DATA_DIR, "crop_recommendation_qa.csv"),
]

EMBEDDING_MODEL_NAME = os.getenv(
    "KM_EMBEDDING_MODEL",
    "intfloat/multilingual-e5-small"
)

BATCH_SIZE = 32


def load_documents():
    documents = []
    metadata = []

    for csv_path in CSV_FILES:
        if not os.path.exists(csv_path):
            print(f"Skipping missing file: {csv_path}")
            continue

        print(f"Loading: {os.path.basename(csv_path)}")

        df = pd.read_csv(csv_path)
        df = df.dropna(subset=["question", "answer"])

        for _, row in df.iterrows():
            question = str(row["question"]).strip()
            answer = str(row["answer"]).strip()

            if not question or not answer:
                continue

            documents.append(f"Q: {question}\nA: {answer}")

            metadata.append({
                "question": question,
                "answer": answer,
                "category": row.get("category", "general"),
                "source": os.path.basename(csv_path),
            })

    return documents, metadata


def build_and_save_index():
    print("Loading documents...")

    documents, metadata = load_documents()

    print(f"Loaded {len(documents)} documents.")

    if not documents:
        raise RuntimeError("No documents found.")

    print("Loading embedding model...")

    model = SentenceTransformer(EMBEDDING_MODEL_NAME)

    dimension = model.get_sentence_embedding_dimension()

    # Build FAISS index
    index = faiss.IndexFlatIP(dimension)

    os.makedirs(VECTORSTORE_DIR, exist_ok=True)

    metadata_path = os.path.join(VECTORSTORE_DIR, "metadata.csv")
    index_path = os.path.join(VECTORSTORE_DIR, "faiss_index.bin")

    # Process documents in batches
    for start in range(0, len(documents), BATCH_SIZE):
        end = min(start + BATCH_SIZE, len(documents))

        batch = documents[start:end]

        print(f"Processing records {start + 1}–{end} of {len(documents)}")

        embeddings = model.encode(
            ["passage: " + doc for doc in batch],
            convert_to_numpy=True,
            show_progress_bar=False,
            batch_size=BATCH_SIZE
        )

        embeddings = np.asarray(embeddings, dtype="float32")

        faiss.normalize_L2(embeddings)

        index.add(embeddings)

        del embeddings

    print("Saving FAISS index...")

    faiss.write_index(index, index_path)

    print("Saving metadata...")

    pd.DataFrame(metadata).to_csv(metadata_path, index=False)

    print("\nIndex built successfully!")
    print(f"Total vectors: {index.ntotal}")
    print(f"Index location: {index_path}")
    print(f"Metadata location: {metadata_path}")


if __name__ == "__main__":
    build_and_save_index()
