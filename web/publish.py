"""Produce a static site, with an offline cache tied to this exact build."""
import base64
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

web = Path(__file__).resolve().parent
output = web.parent / "out" / "pages"
output.parent.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=output.parent) as stage:
    subprocess.run(["dotnet", "publish", str(web / "Workshop.Web.csproj"), "-c", "Release",
                    "-o", stage, "-p:UseSharedCompilation=false"], check=True, cwd=web)
    root = Path(stage) / "wwwroot"
    assets = []
    for path in sorted(root.rglob("*")):
        if path.is_file() and path.name != ".nojekyll":
            digest = base64.b64encode(hashlib.sha256(path.read_bytes()).digest()).decode()
            assets.append((path.relative_to(root).as_posix(), "sha256-" + digest))
    manifest = json.dumps(assets, separators=(",", ":"))
    template = (web / "service-worker.js").read_text(encoding="utf-8")
    release = hashlib.sha256((manifest + template).encode()).hexdigest()
    (root / "sw.js").write_text(
        f"const release='{release}', assets={manifest}\n" + template, encoding="utf-8")
    # Keep stale runtime files from a previous publish out of the Pages artifact.
    if output.exists():
        output.rename(Path(stage) / "previous")
    root.rename(output)
    print(f"{output} · {len(assets)} files")
