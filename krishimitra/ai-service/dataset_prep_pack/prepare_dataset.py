#!/usr/bin/env python3
from pathlib import Path
import argparse, hashlib, csv, shutil

EXTS={".jpg",".jpeg",".png",".bmp",".webp",".tif",".tiff"}
CROPS={"Rice","Tomato","Banana","Cotton","Chilli","Brinjal","Coconut","Sugarcane"}

def digest(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda:f.read(1024*1024),b""): h.update(b)
    return h.hexdigest()

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--input",default="dataset_prep_pack/raw")
    p.add_argument("--output",default="disease/dataset")
    a=p.parse_args(); src=Path(a.input); out=Path(a.output)
    if not src.exists(): raise SystemExit(f"Missing input folder: {src}")
    out.mkdir(parents=True,exist_ok=True)
    seen=set(); rows=[]
    for cropdir in sorted(x for x in src.iterdir() if x.is_dir()):
        crop=cropdir.name
        if crop not in CROPS:
            print("Skipping unknown crop:",crop); continue
        for cls in sorted(x for x in cropdir.iterdir() if x.is_dir()):
            condition=cls.name.strip().replace(" ","_")
            label=f"{crop}___{condition}"; target=out/label; target.mkdir(parents=True,exist_ok=True)
            for img in cls.rglob("*"):
                if not img.is_file() or img.suffix.lower() not in EXTS: continue
                sha=digest(img)
                if sha in seen: continue
                seen.add(sha); dest=target/(sha[:16]+img.suffix.lower())
                shutil.copy2(img,dest)
                rows.append([str(img),str(dest),crop,condition,sha])
    manifest=out.parent/"dataset_manifest.csv"
    with manifest.open("w",newline="",encoding="utf-8") as f:
        w=csv.writer(f); w.writerow(["source_path","output_path","crop","condition","sha256"]); w.writerows(rows)
    print("Unique images copied:",len(rows))
    print("Classes:",len({r[2]+"___"+r[3] for r in rows}))
    print("Manifest:",manifest)
    print("Inspect class counts and remove near-duplicates before creating leakage-safe splits.")

if __name__=="__main__": main()
