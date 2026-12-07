"""Issue #25: one row per credited item file, straight from the Commons API.

Reads the same source list tools/item-art.py fetches, asks Commons for the file's
own licence metadata (LicenseShortName, LicenseUrl, Artist) and writes
docs/licences.md. A record counts as verified when the API returns a licence for
the file and that licence carries no NC or ND clause, which is the only kind this
game can ship if it is sold.

Usage: .venv/bin/python tools/licence-table.py [--check]
  --check  exit 1 when a file has no verifiable licence or an NC/ND clause
"""

import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "licences.md")
UA = {"User-Agent": "RiftCityLicence/1.0 (repo owner)"}

sys.path.insert(0, os.path.join(ROOT, "tools"))
# The source list is the single place a source page is named.
import importlib.util

spec = importlib.util.spec_from_file_location("item_art", os.path.join(ROOT, "tools", "item-art.py"))
item_art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(item_art)

BAD = re.compile(r"\b(NC|ND)\b|NonCommercial|NoDeriv", re.I)


def fetch(url, tries=5):
    for attempt in range(tries):
        try:
            return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read())
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == tries - 1:
                raise
            time.sleep(5 * (attempt + 1))


def batch(kind, values):
    # One request per fifty files: the API is rate limited and 36 single calls
    # answer 429 before the sweep is done.
    out = {}
    for start in range(0, len(values), 50):
        chunk = values[start:start + 50]
        if kind == "ids":
            q = "pageids=" + "|".join(str(v) for v in chunk)
        else:
            q = "titles=" + urllib.parse.quote("|".join(chunk), safe="|")
        url = ("https://commons.wikimedia.org/w/api.php?action=query&format=json"
               "&prop=imageinfo&iiprop=extmetadata|url&", q)
        data = fetch(url[0] + url[1])
        for page in data.get("query", {}).get("pages", {}).values():
            info = (page.get("imageinfo") or [None])[0]
            if not info:
                continue
            out[page["title"]] = (page.get("title"), info.get("descriptionurl"), info.get("extmetadata", {}))
            if page.get("pageid"):
                out[page["pageid"]] = out[page["title"]]
        time.sleep(1)
    return out


def clean(html):
    text = re.sub(r"<[^>]+>", " ", html or "")
    return re.sub(r"\s+", " ", text).strip()


def main():
    rows, bad = [], []
    ids = [pid for _, pid, _ in item_art.ITEMS if isinstance(pid, int)]
    titles = [pid for _, pid, _ in item_art.ITEMS if isinstance(pid, str) and pid.startswith("File:")]
    found = batch("ids", ids)
    found.update(batch("titles", titles))
    for item_id, pid, page in item_art.ITEMS:
        title, url, em = found.get(pid if isinstance(pid, str) else pid, (None, None, {}))
        lic = clean(em.get("LicenseShortName", {}).get("value", ""))
        lic_url = (em.get("LicenseUrl", {}).get("value", "") or "").strip()
        artist = clean(em.get("Artist", {}).get("value", ""))
        ok = bool(title and lic) and not BAD.search(lic)
        if not ok:
            bad.append((item_id, title, lic))
        rows.append((item_id, title or pid, url or page, lic or "none returned", lic_url, artist or "not stated", "verified" if ok else "FAILED"))

    lines = [
        "# Item licence record",
        "",
        "One row per credited item photograph, read from the file's own Wikimedia",
        "Commons record through the API (`action=query&prop=imageinfo&iiprop=extmetadata`).",
        "The licence string is the one Commons publishes, not a paraphrase. A row is",
        "*verified* when the API returned a licence for that file and the licence has",
        "no NC or ND clause; anything else is a failure and is listed as one.",
        "",
        "| file | Commons file | source page | licence as published | artist | verification |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for item_id, title, url, lic, lic_url, artist, verdict in rows:
        shown = lic + (" (" + lic_url + ")" if lic_url else "")
        lines.append("| `%s.png` | %s | %s | %s | %s | %s |" % (
            item_id, title, url, shown.replace("|", "/"), artist.replace("|", "/"), verdict))
    lines += [
        "",
        "%d files, %d verified, %d failed." % (len(rows), len(rows) - len(bad), len(bad)),
        "",
    ]
    if bad:
        lines.append("Failures: " + ", ".join("%s (%s)" % (b[0], b[2]) for b in bad))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("wrote %s: %d rows, %d failed" % (OUT, len(rows), len(bad)))
    for b in bad:
        print("FAIL %s %s %s" % b)
    if "--check" in sys.argv and bad:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
