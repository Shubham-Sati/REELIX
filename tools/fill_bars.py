"""Remove flat bars from the top and bottom of a picture and fill the frame again.
   python3 tools/fill_bars.py <picture.png> [--dry]
klein sometimes draws a shot like a cinema still: flat dark bars at the top and bottom (docs/experiments/2026-12-10-fill-bars).
The picture check redraws those up to 3 times; when the last try still has bars, the pipeline (check step) runs this on it.
It measures the flat rows at the top and bottom, cuts them off, scales the rest up to the full height and trims the sides
evenly, so the size stays the same. The original is kept in ../bar-crops/<name>.png (next to the images folder,
so nothing that lists assets/images sees it). Bars under 2% in all are left alone;
bars over 30% in all are left alone too (the zoom would be too strong). Prints one JSON line with what it did."""
import json, os, subprocess, sys
import numpy as np

FLAT = 10      # a row is flat when 96% of its pixels sit within this many levels (per colour)
MIN_ALL = 0.02 # less than this in total: nothing to do
MAX_ALL = 0.30   # more than this in total (zoom over ~1.43x): too soft and too much lost at the sides

def size(f):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                          "-of", "csv=p=0", f], capture_output=True, text=True, check=True).stdout.strip()
    w, h = out.split(",")[:2]
    return int(w), int(h)

def measure(f):
    w, h = size(f)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    img = np.frombuffer(raw, np.uint8)[: w * h * 3].reshape(h, w, 3).astype(np.int16)
    lo, hi = np.percentile(img, 2, axis=1), np.percentile(img, 98, axis=1)   # per row, per colour
    flat = ((hi - lo) <= FLAT).all(axis=1)
    top = 0
    while top < h and flat[top]: top += 1
    bottom = 0
    while bottom < h - top and flat[h - 1 - bottom]: bottom += 1
    return w, h, top, bottom

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != 1: sys.exit(__doc__)
    f, dry = args[0], "--dry" in sys.argv
    w, h, top, bottom = measure(f)
    res = {"file": f, "top": round(top / h, 3), "bottom": round(bottom / h, 3)}
    if (top + bottom) / h < MIN_ALL: res["done"] = "no bars"
    elif (top + bottom) / h > MAX_ALL: res["done"] = "bars too big, left as is"
    else:
        res["zoom"] = round(h / (h - top - bottom), 3)
        if dry: res["done"] = "would crop"
        else:
            keep = os.path.join(os.path.dirname(os.path.abspath(f)), "..", "bar-crops", os.path.basename(f))
            os.makedirs(os.path.dirname(keep), exist_ok=True)
            if not os.path.exists(keep): os.replace(f, keep)
            res["original"] = os.path.normpath(keep)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", keep, "-vf",
                            f"crop={w}:{h - top - bottom}:0:{top},scale=-2:{h}:flags=lanczos,crop={w}:{h}", f], check=True)
            res["done"] = "cropped"
    print(json.dumps(res))

if __name__ == "__main__":
    main()
