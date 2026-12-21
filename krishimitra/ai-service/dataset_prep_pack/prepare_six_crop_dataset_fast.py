#!/usr/bin/env python3
"""Prepare a six-crop KrishiMitra image-classification dataset from ZIP archives.

Expected archives in ~/Downloads (or pass --downloads):
  * Rice_and_Maize_Dataset.zip
  * Tomato*Dataset*.zip (or any ZIP whose name contains 'tomato')
  * Multi-Crop Disease Dataset.zip (Banana classes are extracted from YOLO boxes)
  * Cotton Leaf Image Dataset for Disease Classificati*.zip
  * Coconut Tree Disease Dataset.zip
  * Sugarcane Leaf Dataset.zip

The script never deletes or modifies source archives. It writes resized images to:
  ai-service/dataset_prep_pack/processed/{train,val,test}/<Crop>__<Class>/

It excludes Maize, Chilli, Brinjal, insect-pest classes, and non-selected crops.
It keeps source-provided train/valid/test splits where available; otherwise it
creates a deterministic 80/10/10 split. Pillow is required: pip install Pillow.
"""
from __future__ import annotations
import argparse, ast, hashlib, io, random, re, sys, zipfile
from collections import Counter
from pathlib import Path, PurePosixPath

IMAGE_EXTS = {'.jpg', '.jpeg', '.png', '.bmp', '.webp'}
SIZE = (224, 224)
SEED = 42


def clean(s: str) -> str:
    s = re.sub(r'[^A-Za-z0-9]+', '_', s.strip()).strip('_')
    return s or 'Unknown'


def split_name(path: str) -> str | None:
    p = path.lower().replace('\\', '/').split('/')
    if any(x in {'train', 'training'} for x in p): return 'train'
    if any(x in {'valid', 'validation', 'val'} for x in p): return 'val'
    if any(x == 'test' for x in p): return 'test'
    return None


def image_bytes(zf: zipfile.ZipFile, name: str) -> bytes:
    return zf.read(name)


def save_image(raw: bytes, dest: Path) -> bool:
    try:
        from PIL import Image, ImageOps
        with Image.open(io.BytesIO(raw)) as im:
            im = ImageOps.exif_transpose(im).convert('RGB')
            im.thumbnail(SIZE, Image.Resampling.LANCZOS)
            canvas = Image.new('RGB', SIZE, (255, 255, 255))
            x, y = (SIZE[0] - im.width)//2, (SIZE[1] - im.height)//2
            canvas.paste(im, (x, y))
            dest.parent.mkdir(parents=True, exist_ok=True)
            canvas.save(dest, 'JPEG', quality=90, optimize=True)
        return True
    except Exception as e:
        print(f'  SKIP unreadable image {dest.name}: {e}')
        return False


def deterministic_split(key: str) -> str:
    n = int(hashlib.sha1(key.encode()).hexdigest()[:8], 16) % 100
    return 'train' if n < 80 else ('val' if n < 90 else 'test')


class Builder:
    def __init__(self, out: Path):
        self.out = out
        self.counts = Counter()
        self.seen = set()
        self.manifest = ['crop,class,split,source_archive,source_member']

    def add(self, crop: str, label: str, split: str | None, source: str, member: str, raw: bytes):
        digest = hashlib.sha256(raw).hexdigest()
        if digest in self.seen: return
        self.seen.add(digest)
        split = split or deterministic_split(digest)
        folder = f'{clean(crop)}__{clean(label)}'
        filename = digest[:16] + '.jpg'
        dest = self.out / split / folder / filename
        if save_image(raw, dest):
            self.counts[(crop, label, split)] += 1
            safe = lambda x: '"' + x.replace('"', '""') + '"'
            self.manifest.append(','.join(map(safe, [crop, label, split, source, member])))

    def extract_simple_zip(self, zf: zipfile.ZipFile, crop: str, source: str,
                           allowed_prefix: str | None = None, exclude_words=()):
        for name in zf.namelist():
            pp = PurePosixPath(name)
            if pp.suffix.lower() not in IMAGE_EXTS: continue
            if allowed_prefix and not name.startswith(allowed_prefix): continue
            parts = [x for x in pp.parts[:-1] if x not in {'.', ''}]
            low = '/'.join(parts).lower()
            if any(w in low for w in exclude_words): continue
            # Find a useful class directory: last directory, excluding split names.
            dirs = [x for x in parts if x.lower() not in {'train','training','valid','validation','val','test','images'}]
            if not dirs: continue
            label = dirs[-1]
            self.add(crop, label, split_name(name), source, name, zf.read(name))


def find_zip(downloads: Path, patterns: list[str], required=True) -> Path | None:
    for pattern in patterns:
        matches = sorted(downloads.glob(pattern))
        if matches: return matches[0]
    if required:
        print(f'MISSING archive matching: {patterns}')
    return None


def nested_zip(outer: zipfile.ZipFile, member: str) -> zipfile.ZipFile:
    return zipfile.ZipFile(io.BytesIO(outer.read(member)))


def process_rice(builder: Builder, path: Path):
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            pp = PurePosixPath(name)
            if pp.suffix.lower() not in IMAGE_EXTS: continue
            low = name.lower()
            if '/rice/' not in '/' + low or '/insect-pests/' in low: continue
            parts = pp.parts
            try: i = next(i for i,p in enumerate(parts) if p.lower() == 'rice')
            except StopIteration: continue
            # expected Rice/Disease/<label>/image or Rice/Healthy/image
            tail = parts[i+1:]
            if not tail: continue
            if tail[0].lower() == 'healthy': label = 'Healthy'
            elif tail[0].lower() == 'disease' and len(tail) >= 3: label = tail[1]
            else: continue
            builder.add('Rice', label, split_name(name), path.name, name, z.read(name))


def process_coconut(builder: Builder, path: Path):
    with zipfile.ZipFile(path) as outer:
        inner_name = next((n for n in outer.namelist() if n.lower().endswith('.zip')), None)
        if not inner_name: raise RuntimeError('No nested coconut ZIP found')
        with nested_zip(outer, inner_name) as z:
            builder.extract_simple_zip(z, 'Coconut', path.name)


def process_cotton(builder: Builder, path: Path):
    with zipfile.ZipFile(path) as outer:
        inner_name = next((n for n in outer.namelist() if 'original' in n.lower() and n.lower().endswith('.zip')), None)
        if not inner_name: raise RuntimeError('Cotton original ZIP not found; augmented archive will not be used')
        with nested_zip(outer, inner_name) as z:
            builder.extract_simple_zip(z, 'Cotton', path.name)


def process_sugarcane(builder: Builder, path: Path):
    with zipfile.ZipFile(path) as outer:
        for member in outer.namelist():
            if not member.lower().endswith('.zip'): continue
            with nested_zip(outer, member) as z:
                # Label is the nested archive's basename, not arbitrary internal folder names.
                label = Path(member).stem
                for name in z.namelist():
                    if PurePosixPath(name).suffix.lower() in IMAGE_EXTS:
                        builder.add('Sugarcane', label, None, path.name, member + '::' + name, z.read(name))


def process_tomato(builder: Builder, path: Path):
    with zipfile.ZipFile(path) as z:
        # Class folders are used as labels; exclude obvious metadata and non-image files.
        builder.extract_simple_zip(z, 'Tomato', path.name,
            exclude_words=('__macosx', 'readme', 'license', 'annotation', 'label'))


def process_banana_from_multicrop(builder: Builder, path: Path):
    """Convert Banana YOLO bounding boxes into cropped classification images.

    Efficiently pairs labels and images by relative path/stem. It does not scan
    the full ZIP member list for each annotation.
    """
    with zipfile.ZipFile(path) as z:
        members = z.namelist()
        yaml_name = next((n for n in members if n.lower().endswith('data.yaml')), None)
        if not yaml_name:
            raise RuntimeError('data.yaml not found in Multi-Crop archive')
        yaml_text = z.read(yaml_name).decode('utf-8', errors='replace')
        m = re.search(r"names:\s*(\[[^\n]+\])", yaml_text)
        if not m:
            raise RuntimeError('Could not parse YOLO class names')
        names = ast.literal_eval(m.group(1))
        banana_ids = {i for i, n in enumerate(names)
                      if n.lower().startswith('banana_') and 'insectpest' not in n.lower()}

        try:
            from PIL import Image, ImageOps
        except ImportError:
            raise RuntimeError('Pillow missing. Activate venv and run: pip install Pillow')

        # Map (split, relative path below the dataset root, stem) -> archive member.
        # The dataset uses parallel .../images/... and .../labels/... directories.
        image_lookup = {}
        label_files = []
        for member in members:
            lower = member.lower().replace('\\', '/')
            suffix = PurePosixPath(member).suffix.lower()
            if '/labels/' in lower and suffix == '.txt':
                label_files.append(member)
            elif '/images/' in lower and suffix in IMAGE_EXTS:
                before, after = lower.split('/images/', 1)
                split = split_name(member)
                if split:
                    image_lookup[(split, before, str(PurePosixPath(after).parent), PurePosixPath(after).stem)] = member

        print(f'  Indexed {len(image_lookup):,} images; found {len(label_files):,} annotation files.')
        processed = 0
        matched = 0
        crops_saved_before = sum(v for (c, _, _), v in builder.counts.items() if c == 'Banana')

        for number, label_file in enumerate(label_files, 1):
            split = split_name(label_file)
            if not split:
                continue
            normalized = label_file.replace('\\', '/')
            before, after = normalized.lower().split('/labels/', 1)
            relative = PurePosixPath(after)
            key = (split, before, str(relative.parent), relative.stem)
            img_name = image_lookup.get(key)
            if not img_name:
                continue
            matched += 1
            try:
                label_text = z.read(label_file).decode('utf-8', errors='replace')
                # Avoid opening images with no selected Banana class boxes.
                selected = []
                for line in label_text.splitlines():
                    vals = line.split()
                    if len(vals) != 5:
                        continue
                    try:
                        cls = int(float(vals[0]))
                    except ValueError:
                        continue
                    if cls in banana_ids:
                        selected.append((cls, vals[1:]))
                if not selected:
                    continue

                with Image.open(io.BytesIO(z.read(img_name))) as im0:
                    im = ImageOps.exif_transpose(im0).convert('RGB')
                    w, h = im.size
                    for idx, (cls, coords) in enumerate(selected):
                        try:
                            cx, cy, bw, bh = map(float, coords)
                        except ValueError:
                            continue
                        x1 = max(0, int((cx - bw / 2) * w))
                        y1 = max(0, int((cy - bh / 2) * h))
                        x2 = min(w, int((cx + bw / 2) * w))
                        y2 = min(h, int((cy + bh / 2) * h))
                        if x2 <= x1 or y2 <= y1:
                            continue
                        crop_img = im.crop((x1, y1, x2, y2))
                        buf = io.BytesIO()
                        crop_img.save(buf, format='JPEG', quality=95)
                        label = names[cls].replace('banana_', '')
                        builder.add('Banana', label, split, path.name,
                                    f'{img_name}::{label_file}::{idx}', buf.getvalue())
                processed += 1
            except Exception as e:
                print(f'  SKIP Banana annotation {label_file}: {e}')

            if number % 2000 == 0:
                saved = sum(v for (c, _, _), v in builder.counts.items() if c == 'Banana') - crops_saved_before
                print(f'  Progress: {number:,}/{len(label_files):,} labels | {matched:,} matched images | {saved:,} unique crops saved')

        saved = sum(v for (c, _, _), v in builder.counts.items() if c == 'Banana') - crops_saved_before
        print(f'  Banana complete: {matched:,} matched images; {processed:,} images processed; {saved:,} unique crops saved.')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--downloads', type=Path, default=Path.home() / 'Downloads')
    ap.add_argument('--output', type=Path, default=Path('ai-service/dataset_prep_pack/processed'))
    args = ap.parse_args()
    try:
        import PIL  # noqa
    except ImportError:
        sys.exit('Pillow is required. Run: pip install Pillow')
    downloads = args.downloads.expanduser().resolve()
    out = args.output.resolve()
    print('Downloads:', downloads)
    print('Output:', out)
    # Find each selected source. Edit patterns if your downloaded filenames differ.
    rice = find_zip(downloads, ['Rice_and_Maize_Dataset.zip', '*Rice*Maize*.zip'])
    tomato = find_zip(downloads, ['*Tomato*Dataset*.zip', '*Tomato*.zip'])
    multicrop = find_zip(downloads, ['Multi-Crop Disease Dataset.zip', '*Multi*Crop*.zip'])
    cotton = find_zip(downloads, ['Cotton Leaf Image Dataset for Disease Classificati*.zip', '*Cotton*Disease*.zip'])
    coconut = find_zip(downloads, ['Coconut Tree Disease Dataset.zip', '*Coconut*Disease*.zip'])
    sugar = find_zip(downloads, ['Sugarcane Leaf Dataset.zip', '*Sugarcane*.zip'])
    missing = [n for n,p in [('Rice',rice),('Tomato',tomato),('Banana source (Multi-Crop)',multicrop),('Cotton',cotton),('Coconut',coconut),('Sugarcane',sugar)] if p is None]
    if missing:
        sys.exit('\nMissing required archive(s): ' + ', '.join(missing) + '\nNo extraction was started. Check filenames in Downloads and adjust the patterns near the bottom of this script.')
    out.mkdir(parents=True, exist_ok=True)
    builder = Builder(out)
    tasks = [
        ('Rice', lambda: process_rice(builder, rice)),
        ('Tomato', lambda: process_tomato(builder, tomato)),
        ('Banana', lambda: process_banana_from_multicrop(builder, multicrop)),
        ('Cotton', lambda: process_cotton(builder, cotton)),
        ('Coconut', lambda: process_coconut(builder, coconut)),
        ('Sugarcane', lambda: process_sugarcane(builder, sugar)),
    ]
    for crop, task in tasks:
        print(f'\n=== Preparing {crop} ===')
        task()
        print('  Done')
    (out / 'manifest.csv').write_text('\n'.join(builder.manifest), encoding='utf-8')
    print('\n=== IMAGE COUNTS ===')
    totals = Counter()
    for (crop, label, split), count in sorted(builder.counts.items()):
        print(f'{crop:10} | {label:28} | {split:5} | {count:6}')
        totals[crop] += count
    print('\n=== CROP TOTALS ===')
    for crop, count in sorted(totals.items()): print(f'{crop:10}: {count}')
    print(f'\nTotal processed images: {sum(totals.values())}')
    print('Manifest:', out / 'manifest.csv')
    print('\nNOTE: Review class names/counts and dataset licenses before training. Coconut has no healthy class in the inspected source.')

if __name__ == '__main__':
    main()
