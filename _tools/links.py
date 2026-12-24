"""Checks that every relative markdown link in the repo resolves. Exit 1 on a broken link."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {"node_modules", ".next", ".git", "public"}
LINK = re.compile(r"\[[^\]]*\]\(([^)\s]+)\)")

broken = []
for md in ROOT.rglob("*.md"):
    if any(part in SKIP for part in md.relative_to(ROOT).parts):
        continue
    for target in LINK.findall(md.read_text(encoding="utf-8")):
        if re.match(r"^[a-z]+:", target) or target.startswith("#"):
            continue
        path = (md.parent / target.split("#")[0]).resolve()
        if not path.exists():
            broken.append(f"{md.relative_to(ROOT)} -> {target}")

for b in broken:
    print("broken:", b)
print(f"{'FAIL' if broken else 'ok'}: {len(broken)} broken links")
sys.exit(1 if broken else 0)
