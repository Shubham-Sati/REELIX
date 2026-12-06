#!/usr/bin/env python3
"""Real reference photos of an animal from iNaturalist (P1 in todos/2_pipeline_upgrade.md, 30 Nov 2026).
  python3 tools/ref_photo.py "<latin or common name>" <out_dir> <file-stem> [count] [--commons]
Finds the species, then its research-grade observation photos with an open licence (CC0, CC-BY, CC-BY-SA), most-voted
first, and saves <out_dir>/<stem>-photo-1.jpg ... plus <out_dir>/<stem>-photo.json (taxon, licence, credit line, source URL).
The photo is used as the klein reference for the hero picture, so the BODY comes from the real animal and klein only
changes the look. Prints the saved paths; prints nothing (exit 0) when no open-licence photo is found.
Fallback (30 Nov 2026): when iNaturalist has no such species (dog breeds, cat breeds), Wikimedia Commons is searched instead.
The pipeline fetches ~6 candidates and a Claude photo check keeps only clear photos of the animal (iNaturalist's most-voted
goldfish photo was a heron eating a fish)."""
import json, os, re, subprocess, sys, urllib.parse, urllib.request

API = "https://api.inaturalist.org/v1"
UA = {"User-Agent": "reelix-ref-photo/1.0"}
OPEN = {"cc0", "cc-by", "cc-by-sa"}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r: return json.load(r)

def main():
    name, out, stem = sys.argv[1], sys.argv[2], sys.argv[3]
    count = int(sys.argv[4]) if len(sys.argv) > 4 else 2
    if "--commons" in sys.argv: return commons(name, out, stem, count)   # second try when no iNaturalist photo was usable
    taxa = get(f"{API}/taxa?" + urllib.parse.urlencode({"q": name, "per_page": 5, "is_active": "true"})).get("results", [])
    taxa = [t for t in taxa if t.get("rank") in ("species", "subspecies", "genus")]
    if not taxa: return commons(name, out, stem, count)
    t = taxa[0]
    obs = get(f"{API}/observations?" + urllib.parse.urlencode({"taxon_id": t["id"], "quality_grade": "research", "photo_license": ",".join(sorted(OPEN)),
                                                                "photos": "true", "order_by": "votes", "per_page": 30})).get("results", [])
    os.makedirs(out, exist_ok=True); saved, meta = [], []
    for o in obs:
        for p in o.get("photos", [])[:1]:   # first photo of an observation = usually the clearest whole animal
            if (p.get("license_code") or "").lower() not in OPEN or len(saved) >= count: continue
            url = p["url"].replace("square", "large")
            f = os.path.join(out, f"{stem}-photo-{len(saved) + 1}.jpg")
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r, open(f, "wb") as w: w.write(r.read())
            # photographers often sign the bottom edge, and klein copies the signature: cut the bottom 8% off
            subprocess.run(["magick", f, "-gravity", "south", "-chop", "0x8%", f], check=False)
            saved.append(f); meta.append({"file": os.path.basename(f), "licence": p["license_code"], "credit": p.get("attribution", ""),
                                          "source": f"https://www.inaturalist.org/observations/{o['id']}"})
        if len(saved) >= count: break
    if saved:
        json.dump({"query": name, "taxon": t.get("name"), "common": t.get("preferred_common_name"), "photos": meta},
                  open(os.path.join(out, f"{stem}-photo.json"), "w"), indent=1)
        print("\n".join(saved))

def commons(name, out, stem, count):
    """Wikimedia Commons photos with an open licence (CC0, CC BY, CC BY-SA, public domain)."""
    q = {"action": "query", "format": "json", "generator": "search", "gsrsearch": f"{name} filetype:bitmap", "gsrnamespace": 6,
         "gsrlimit": 30, "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": 1024}
    pages = sorted(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(q)).get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 99))
    os.makedirs(out, exist_ok=True); saved, meta = [], []
    for p in pages:
        if len(saved) >= count: break
        ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata", {})
        lic = md.get("LicenseShortName", {}).get("value", "")
        if not re.match(r"(CC0|CC BY(-SA)? [0-9.]+|Public domain)$", lic, re.I) or not ii.get("thumburl"): continue
        if not re.search(r"\.(jpe?g|png)$", p.get("title", ""), re.I): continue
        f = os.path.join(out, f"{stem}-photo-{len(saved) + 1}.jpg")
        with urllib.request.urlopen(urllib.request.Request(ii["thumburl"], headers=UA), timeout=60) as r, open(f, "wb") as w: w.write(r.read())
        subprocess.run(["magick", f, "-gravity", "south", "-chop", "0x8%", f], check=False)
        artist = re.sub(r"<[^>]+>", "", md.get("Artist", {}).get("value", "")).strip()
        saved.append(f); meta.append({"file": os.path.basename(f), "licence": lic, "credit": f"{artist} ({lic})", "source": ii.get("descriptionurl", "")})
    if saved:
        json.dump({"query": name, "taxon": None, "common": name, "source": "Wikimedia Commons", "photos": meta}, open(os.path.join(out, f"{stem}-photo.json"), "w"), indent=1)
        print("\n".join(saved))

if __name__ == "__main__": main()
