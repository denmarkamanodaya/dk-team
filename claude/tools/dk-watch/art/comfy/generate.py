"""Generate dk-watch sprite source images with a local ComfyUI (Qwen-Image 2512 + Qwen-Image-Edit 2509).

Standard library only. Every image is reproducible from (workflow, prompt, seed); each run appends a line to
out/manifest.jsonl. Outputs land in out/ (git-ignored); the frames you keep are listed in picks.json.

  python generate.py idle [--roles lead,tester] [--n 4]      text-to-image: idle pose of each role
  python generate.py poses ROLE=FILE ... [--n 4]              edit: idle/attack/kneel/victory from a chosen idle image
  python generate.py variant implementer-2 POSE=FILE ... [--n 2]   edit: recolour each chosen implementer frame
  python generate.py boss [--n 4]                             text-to-image: the boss (facing right)
  python generate.py scene [--n 4]                            text-to-image: arena background, 1664x1040

Set COMFYUI_URL to use a ComfyUI other than http://127.0.0.1:8188.
"""
import argparse
import json
import os
import sys
import time
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
URL = os.environ.get("COMFYUI_URL", "http://127.0.0.1:8188").rstrip("/")
PROMPTS = json.loads((HERE / "prompts.json").read_text(encoding="utf-8"))
SEED_BASE = 7100


def _req(path, data=None, headers=None, timeout=120):
    req = urllib.request.Request(URL + path, data=data, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def upload(path: Path) -> str:
    """Upload an image to ComfyUI's input folder; returns the name LoadImage should use."""
    boundary = uuid.uuid4().hex
    name = f"dkwatch_{path.parent.name}_{path.name}"
    body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{name}\"\r\n"
            f"Content-Type: image/png\r\n\r\n").encode() + path.read_bytes() + \
           f"\r\n--{boundary}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\ntrue\r\n--{boundary}--\r\n".encode()
    res = json.loads(_req("/upload/image", body, {"Content-Type": f"multipart/form-data; boundary={boundary}"}))
    return res["name"]


def run(wf: dict, dest: Path) -> Path:
    pid = json.loads(_req("/prompt", json.dumps({"prompt": wf, "client_id": uuid.uuid4().hex}).encode(),
                          {"Content-Type": "application/json"}))["prompt_id"]
    t0 = time.time()
    while True:
        hist = json.loads(_req(f"/history/{pid}")).get(pid)
        if hist and hist.get("status", {}).get("completed"):
            break
        if hist and hist.get("status", {}).get("status_str") == "error":
            raise RuntimeError(json.dumps(hist["status"])[:800])
        if time.time() - t0 > 900:
            raise TimeoutError(pid)
        time.sleep(1.0)
    img = next(i for o in hist["outputs"].values() for i in o.get("images", []))
    q = urllib.parse.urlencode({"filename": img["filename"], "subfolder": img.get("subfolder", ""), "type": img["type"]})
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(_req(f"/view?{q}"))
    return dest


def log(**rec):
    OUT.mkdir(exist_ok=True)
    with (OUT / "manifest.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps(rec) + "\n")


def t2i(key: str, prompt: str, n: int, w=1024, h=1024):
    for i in range(n):
        seed = SEED_BASE + i
        wf = json.loads((HERE / "workflow-t2i.json").read_text())
        wf["6"]["inputs"]["text"] = prompt
        wf["3"]["inputs"]["seed"] = seed
        wf["58"]["inputs"].update(width=w, height=h)
        dest = run(wf, OUT / key / f"{key}_s{seed}.png")
        log(kind="t2i", key=key, seed=seed, width=w, height=h, prompt=prompt, file=str(dest.relative_to(HERE)))
        print(dest.relative_to(HERE), flush=True)


def edit(key: str, src: Path, prompt: str, n: int):
    name = upload(src)
    for i in range(n):
        seed = SEED_BASE + i
        wf = json.loads((HERE / "workflow-edit.json").read_text())
        wf["10"]["inputs"]["image"] = name
        wf["20"]["inputs"]["prompt"] = prompt
        wf["40"]["inputs"]["seed"] = seed
        dest = run(wf, OUT / key / f"{key}_s{seed}.png")
        log(kind="edit", key=key, seed=seed, src=str(src.relative_to(HERE)) if src.is_relative_to(HERE) else str(src),
            prompt=prompt, file=str(dest.relative_to(HERE)))
        print(dest.relative_to(HERE), flush=True)


def pairs(items):
    out = {}
    for it in items:
        k, _, v = it.partition("=")
        p = Path(v) if Path(v).is_absolute() else HERE / v
        if not p.exists():
            sys.exit(f"no such file: {p}")
        out[k] = p
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["idle", "poses", "variant", "boss", "scene"])
    ap.add_argument("items", nargs="*")
    ap.add_argument("--roles", default=",".join(PROMPTS["roles"]))
    ap.add_argument("--only", default="idle,attack,kneel,victory", help="poses to make (poses command)")
    ap.add_argument("--n", type=int, default=4)
    a = ap.parse_args()
    if a.cmd == "idle":
        for r in a.roles.split(","):
            t2i(f"{r}-idle", PROMPTS["style"].format(look=PROMPTS["roles"][r]["look"]), a.n)
    elif a.cmd == "poses":
        for role, src in pairs(a.items).items():
            base = role.removesuffix("-2") if role not in PROMPTS["roles"] else role
            for pose in a.only.split(","):
                edit(f"{role}-{pose}" if pose != "idle" else f"{role}-idle-edit", src, PROMPTS["poses"][pose].format(item=PROMPTS["roles"][base]["item"]), a.n)
    elif a.cmd == "variant":
        key = a.items[0]
        for pose, src in pairs(a.items[1:]).items():
            edit(f"{key}-{pose}", src, PROMPTS["variants"][key]["edit"], a.n)
    elif a.cmd == "boss":
        t2i("boss", PROMPTS["boss"], a.n)
    elif a.cmd == "scene":
        t2i("scene", PROMPTS["scene"], a.n, 1664, 1040)


if __name__ == "__main__":
    main()
