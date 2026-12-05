"""Turn the generated images listed in picks.json into dk-watch pixel sheets.

Needs Pillow + numpy (ComfyUI's embedded Python has both). For each sheet it writes out/sheets/<name>.json
({w, h, px: [hex or null]}, read by to-svg.mjs) and out/sheets/<name>.png (a 4x preview).

  python postprocess.py                 all sheets in picks.json
  python postprocess.py lead boss       only these
  python postprocess.py --fit out/lead-idle/*.png    report how well candidate idle images fit a frame

Geometry (2x the original dk-watch contract):
  characters: 4 frames of 110x128 (idle, attack, kneel, victory), facing left, feet on y=124,
              head near (76, 52); attack is aligned on the feet, the other frames on the face. All four frames
              should come from the edit model (generate.py poses), so they share one scale.
  boss:       200x200, facing right, standing on y=198.
  far / near: 1x (320x200) by default, since the page blurs far and the floor reads well chunky; far_scale /
              near_scale 2 make 640x400. far gets braziers at TORCHES (2x coords), near is the floor from floor_y.
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageEnhance, ImageFilter

HERE = Path(__file__).resolve().parent
SHEETS = HERE / "out" / "sheets"
FW, FH, FEET, HEAD_X = 110, 128, 124, 72   # HEAD_X: where the face goes; the head centre lands near x=76
TORCHES = [(176, 148), (340, 160), (500, 140)]
OUTLINE = (20, 10, 30)


# ---------- cut-out ----------
def cutout(path: Path, tol=42, erode=3):
    """RGBA with the plain light background removed: flood-fill from the border, then enclosed pockets of
    exactly the background colour (gaps between an arm and the body)."""
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.int16)
    h, w, _ = a.shape
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(border, axis=0)
    dist = np.abs(a - bg).max(axis=2)
    cand = dist < tol
    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if cand[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if cand[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and cand[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    # enclosed pockets: tight colour match + reasonably big
    pocket = (dist < 10) & ~seen
    lab = label(pocket)
    if lab.max():
        sizes = np.bincount(lab.ravel())
        big = np.where(sizes > 600)[0]; big = big[big > 0]
        seen |= np.isin(lab, big)
    alpha = Image.fromarray(np.where(seen, 0, 255).astype(np.uint8), "L")
    if erode > 1:   # peel light glow/fringe pixels the model leaves around the outline (invisible after ~10x shrink)
        alpha = alpha.filter(ImageFilter.MinFilter(erode))
    rgba = Image.fromarray(a.astype(np.uint8), "RGB").convert("RGBA")
    rgba.putalpha(alpha)
    return rgba


def label(mask):
    """4-connected component labels (small pure-numpy/BFS helper; masks here are sparse)."""
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32)
    n = 0
    ys, xs = np.nonzero(mask)
    for y0, x0 in zip(ys, xs):
        if lab[y0, x0]: continue
        n += 1; lab[y0, x0] = n; q = deque([(y0, x0)])
        while q:
            y, x = q.popleft()
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = n; q.append((ny, nx))
    return lab


def bbox(rgba):
    al = np.asarray(rgba)[:, :, 3] > 0
    ys, xs = np.nonzero(al)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def face_x(rgba):
    f = face(rgba)
    return f and f[0]


def face(rgba):
    """(x, area) of the face: the biggest blob of skin-coloured pixels in the top 45% of the figure, or None."""
    x0, y0, x1, y1 = bbox(rgba)
    a = np.asarray(rgba).astype(np.int16)
    band = a[y0:y0 + int((y1 - y0) * 0.45), x0:x1]
    r, g, b, al = band[..., 0], band[..., 1], band[..., 2], band[..., 3]
    skin = (al > 0) & (r > 150) & (r > g + 12) & (g > b + 6) & (r - b > 40) & (r - b < 140)
    if skin.sum() < 80:
        return None
    lab = label(skin)
    sizes = np.bincount(lab.ravel()); sizes[0] = 0
    ys, xs = np.nonzero(lab == sizes.argmax())
    return x0 + xs.mean(), len(xs)


def feet_x(rgba):
    x0, y0, x1, y1 = bbox(rgba)
    al = np.asarray(rgba)[y1 - max(4, (y1 - y0) // 8):y1, :, 3] > 0
    return np.nonzero(al)[1].mean()


# ---------- pixel helpers ----------
def punch(img, contrast=1.08, color=1.12):
    rgb = ImageEnhance.Color(ImageEnhance.Contrast(img.convert("RGB")).enhance(contrast)).enhance(color)
    out = rgb.convert("RGBA"); out.putalpha(img.getchannel("A")); return out


def _with_alpha(rgb, alpha):
    out = rgb.convert("RGBA"); out.putalpha(alpha); return out


def shrink(rgba, s):
    """Downscale ~10x keeping pixel-art detail: thicken dark lines first (a 5-px min filter blended in, so eyes and
    outlines survive the averaging), resize with Lanczos, binarise alpha, then a 1-px unsharp mask."""
    w, h = rgba.size
    rgb = rgba.convert("RGB")
    if s < 0.5:
        rgb = ImageChops.darker(rgb, Image.blend(rgb, rgb.filter(ImageFilter.MinFilter(5)), 0.6))
    small = _with_alpha(rgb, rgba.getchannel("A")).resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    a = np.asarray(small).copy()
    a[..., 3] = np.where(a[..., 3] >= 140, 255, 0)
    small = Image.fromarray(a, "RGBA")
    return _with_alpha(small.convert("RGB").filter(ImageFilter.UnsharpMask(1, 90, 0)), small.getchannel("A"))


def flatten(rgb, colors, mode=3):
    """Opaque image -> `colors` colours, then a mode filter on the palette indices (cleans speckle into longer
    same-colour runs, which keeps the SVG small) without inventing new colours."""
    q = rgb.convert("RGB").quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    if mode:
        q = q.filter(ImageFilter.ModeFilter(mode))
    return q.convert("RGBA")


def quantize(rgba, colors):
    """Shared palette for the whole sheet, no dithering; transparent stays transparent."""
    a = np.asarray(rgba)
    op = a[..., 3] > 0
    rgb = a[..., :3].copy()
    if op.any():
        rgb[~op] = rgb[op][0]
    q = Image.fromarray(rgb, "RGB").quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out = np.dstack([np.asarray(q), np.where(op, 255, 0).astype(np.uint8)])
    return Image.fromarray(out, "RGBA")


def outline(rgba):
    """1-px outline outside the figure, as art/hd.mjs does: dark under the figure, a darkened neighbour elsewhere."""
    a = np.asarray(rgba).copy()
    h, w, _ = a.shape
    op = a[..., 3] > 0
    res = a.copy()
    for y in range(h):
        for x in range(w):
            if op[y, x]: continue
            nb = None
            for dy, dx in ((-1, 0), (0, -1), (0, 1), (1, 0)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and op[ny, nx]: nb = (dy, dx, a[ny, nx]); break
            if nb is None: continue
            if nb[0] == -1:
                c = OUTLINE
            else:
                c = tuple(int(int(v) + (o - int(v)) * 0.72) for v, o in zip(nb[2][:3], OUTLINE))
            res[y, x] = (*c, 255)
    return Image.fromarray(res, "RGBA")


def save(name, img, scale=4):
    SHEETS.mkdir(parents=True, exist_ok=True)
    a = np.asarray(img)
    px = ["#%02x%02x%02x" % tuple(p[:3]) if p[3] else None for p in a.reshape(-1, 4)]
    (SHEETS / f"{name}.json").write_text(json.dumps({"w": img.width, "h": img.height, "px": px}))
    prev = Image.new("RGBA", img.size, (40, 24, 40, 255)); prev.alpha_composite(img)
    prev.resize((img.width * scale, img.height * scale), Image.NEAREST).save(SHEETS / f"{name}.png")
    print(f"{name}: {img.width}x{img.height}, {len(set(p for p in px if p))} colours")


# ---------- characters ----------
POSES = ["idle", "attack", "kneel", "victory"]


def place(cut, s, anchor_x, target_x):
    """Shrink the cropped figure and return (small image, left x, top y) in frame coords."""
    x0, y0, x1, y1 = bbox(cut)
    small = shrink(cut.crop((x0, y0, x1, y1)), s)
    sx0, sy0, sx1, sy1 = bbox(small)
    small = small.crop((sx0, sy0, sx1, sy1))
    left = round(target_x - (anchor_x - x0) * s)
    top = FEET - small.height
    return small, left, top


def char_sheet(name, spec, report=False):
    height = spec.get("height", 88)
    cuts = {p: punch(cutout(HERE / spec[p], erode=spec.get("erode", 3))) for p in POSES}
    idle = cuts["idle"]
    s = height / (bbox(idle)[3] - bbox(idle)[1])
    fx = face_x(idle)
    head_off = (fx - feet_x(idle)) * s if fx is not None else 0
    frames, notes = [], []
    for p in POSES:
        cut = cuts[p]
        # all four frames come from the edit model (idle too), which keeps the character's size, so one scale fits
        # all; picks.json can correct a frame with <pose>_scale when the model drew it bigger or smaller
        auto = 1.0
        ss = s * spec.get(f"{p}_scale", auto)
        if p == "attack" or face_x(cut) is None:
            anchor, target = feet_x(cut), HEAD_X - head_off   # feet where the idle feet are
        else:
            anchor, target = face_x(cut), HEAD_X
        target += spec.get(f"{p}_dx", 0)
        for _ in range(12):   # shrink a little until the frame fits (1 px kept for the outline)
            small, left, top = place(cut, ss, anchor, target)
            left = min(max(left, 1), FW - 1 - small.width) if small.width <= FW - 2 else left
            if small.width <= FW - 2 and top >= 1:
                break
            ss *= 0.97
        if ss < s * spec.get(f"{p}_scale", auto) * 0.999:
            notes.append(f"{p} shrunk to fit")
        frame = Image.new("RGBA", (FW, FH))
        frame.alpha_composite(small, (left, top))
        frames.append(frame)
    sheet = Image.new("RGBA", (FW * 4, FH))
    for i, f in enumerate(frames):
        sheet.alpha_composite(f, (i * FW, 0))
    sheet = quantize(sheet, spec.get("colors", 48))
    frames = [outline(sheet.crop((i * FW, 0, (i + 1) * FW, FH))) for i in range(4)]
    final = Image.new("RGBA", (FW * 4, FH))
    for i, f in enumerate(frames):
        final.alpha_composite(f, (i * FW, 0))
    save(name, final)
    if notes: print("   ", "; ".join(notes))


def fit_report(paths):
    """For candidate idle images: the figure height you get with the face at x=HEAD_X and everything inside 110 px."""
    for p in paths:
        cut = cutout(Path(p))
        x0, y0, x1, y1 = bbox(cut)
        fx = face_x(cut)
        if fx is None:
            print(f"{p}: no face found"); continue
        # with height H: scale k = H/(y1-y0); need the figure inside 1..FW-2 with the face at HEAD_X
        kmax = min((HEAD_X - 1) / max(fx - x0, 1), (FW - 2 - HEAD_X) / max(x1 - fx, 1))
        hmax = min(96, kmax * (y1 - y0))
        print(f"{p}: max height {hmax:.0f}px  (figure {x1 - x0}x{y1 - y0}, face x {fx - x0:.0f} from left)")


# ---------- boss ----------
def boss_sheet(spec):
    cut = punch(cutout(HERE / spec["file"]))
    if spec.get("flip"):
        cut = cut.transpose(Image.FLIP_LEFT_RIGHT)
    x0, y0, x1, y1 = bbox(cut)
    s = min(196 / (x1 - x0), 196 / (y1 - y0))
    small = shrink(cut.crop((x0, y0, x1, y1)), s)
    small = small.crop(bbox(small))
    img = Image.new("RGBA", (200, 200))
    img.alpha_composite(small, ((200 - small.width) // 2, 198 - small.height))
    save("boss", outline(quantize(img, spec.get("colors", 32))))


# ---------- backgrounds ----------
def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


# a brazier: flame rows (top to bottom) as (half-width, colour), then an iron bowl, then a pole
FLAME = [(0, "#ffd23f"), (1, "#ff9a2a"), (1, "#ffd23f"), (2, "#ff9a2a"), (2, "#fff3b0"), (3, "#ff9a2a"),
         (3, "#ffd23f"), (3, "#ff7a1a"), (4, "#ff9a2a"), (4, "#ff7a1a")]
IRON, IRON_HI = hexrgb("#1e1418"), hexrgb("#5a4a4a")


FLAME_1X = [(0, "#fff3b0"), (0, "#ffd23f"), (1, "#ff9a2a"), (1, "#ffd23f"), (1, "#ff7a1a")]


def torches_1x(img):
    """The same brazier at 1x (for a 320x200 far layer), at TORCHES / 2."""
    px = img.load()
    W, H = img.size
    def put(x, y, c):
        if 0 <= x < W and 0 <= y < H: px[x, y] = c
    for tx2, ty2 in TORCHES:
        tx, ty = tx2 // 2, ty2 // 2
        top = ty - 3
        for r, (hw, c) in enumerate(FLAME_1X):
            for dx in range(-hw, hw + 1): put(tx + dx, top + r, hexrgb(c))
        by = top + len(FLAME_1X)
        for dx in range(-2, 3): put(tx + dx, by, IRON_HI)
        for dx in range(-1, 2): put(tx + dx, by + 1, IRON)
        y = by + 2
        while y < min(H, by + 35):
            r, g, b, _ = px[tx, y]
            if y > by + 4 and max(r, g, b) < 120 and max(r, g, b) - min(r, g, b) < 45:
                break
            put(tx, y, IRON)
            y += 1


def torches(img):
    """A brazier at each TORCHES point (the flame's centre), where the page draws its glows. The pole runs down
    until it meets the wall (a dark, unsaturated pixel), at most 70 px, so the fire stands on the ruins."""
    px = img.load()
    W, H = img.size
    def put(x, y, c):
        if 0 <= x < W and 0 <= y < H: px[x, y] = c
    for tx, ty in TORCHES:
        top = ty - 6
        for r, (hw, c) in enumerate(FLAME):
            for dx in range(-hw, hw + 1):
                inner = abs(dx) < hw - 1
                put(tx + dx, top + r, hexrgb("#fff3b0") if inner and r > 3 else hexrgb(c))
        by = top + len(FLAME)
        for dx in range(-5, 6): put(tx + dx, by, IRON_HI)
        for dx in range(-4, 5): put(tx + dx, by + 1, IRON)
        for dx in range(-2, 3): put(tx + dx, by + 2, IRON)
        y = by + 3
        while y < min(H, by + 70):
            r, g, b, _ = px[tx, y]
            if y > by + 8 and max(r, g, b) < 120 and max(r, g, b) - min(r, g, b) < 45:
                break
            put(tx, y, IRON); put(tx + 1, y, IRON_HI)
            y += 1
        for dx in range(-2, 4): put(tx + dx, y, IRON)


def scene_sheets(spec):
    src = Image.open(HERE / spec["file"]).convert("RGB")
    base = ImageEnhance.Color(ImageEnhance.Contrast(src).enhance(1.06)).enhance(1.1)
    # far is blurred by the page, so by default it is made at 1x (320x200, the page sizes it in CSS): a quarter of the
    # SVG size for no visible loss. The braziers are drawn on top at the matching scale.
    fs = spec.get("far_scale", 1)
    far = flatten(base.resize((320 * fs, 200 * fs), Image.LANCZOS), spec.get("far_colors", 24), spec.get("far_mode", 3))
    (torches_1x if fs == 1 else torches)(far)
    save("far", far, scale=4 // fs)
    # near: the floor, sharp, transparent above floor_y (given in 2x coordinates). 1x by default too (the old dungeon
    # floor's scale), which keeps the SVG small; near_scale 2 for a finer floor.
    ns = spec.get("near_scale", 1)
    W, H = 320 * ns, 200 * ns
    floor = spec.get("floor_y", 224) * ns // 2
    near = flatten(base.resize((W, H), Image.LANCZOS), spec.get("near_colors", 24), spec.get("near_mode", 3))
    a = np.asarray(near).copy()
    a[:floor, :, 3] = 0
    edge = 4 * ns
    for y in range(floor, floor + edge):   # dithered top edge so the sharp floor melts into the blurred wall
        for x in range(W):
            if ((x + y) % 2 == 0 and (y - floor) < edge // 2) or ((x * 3 + y) % 4 == 0 and (y - floor) < edge):
                a[y, x, 3] = 0
    save("near", Image.fromarray(a, "RGBA"), scale=4 // ns)


def main():
    args = sys.argv[1:]
    if args[:1] == ["--fit"]:
        return fit_report(args[1:])
    picks = json.loads((HERE / "picks.json").read_text(encoding="utf-8"))
    for name, spec in picks.items():
        if name.startswith("_") or (args and name not in args):
            continue
        if name == "boss":
            boss_sheet(spec)
        elif name == "scene":
            scene_sheets(spec)
        else:
            char_sheet(name, spec)


if __name__ == "__main__":
    main()
