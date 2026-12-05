# Richer dk-watch sprites with a local image model

The sprites that ship with dk-watch are HD-2D pixel art made this way, with a local image model (how, with every prompt and seed: `claude/tools/dk-watch/art/comfy/NOTES.md`). The original hand-made sprites drawn by code (`claude/tools/dk-watch/art/*.mjs`) are kept as a dependency-free fallback. This guide is for making your own set on your machine with a free, local image model, then dropping it into dk-watch. Nothing here calls a paid API.

**If you already run ComfyUI** (for example with Qwen-Image 2512 and Qwen-Image-Edit 2509, as the shipped set used), skip the install and model steps: `art/comfy/generate.py` drives any local ComfyUI, and the edit model keeps one character consistent across its four poses better than SDXL img2img does.

It is written as **one prompt to paste into Claude Code** on the machine that has the graphics card. Read it first: it installs software and downloads several GB of model files.

## What you need

| Need | Minimum | Notes |
|---|---|---|
| GPU | NVIDIA, 12 GB VRAM (16 GB recommended) | tested target: RTX 5080 16 GB, 64 GB RAM |
| OS | Windows 11 or Linux | the prompt says Windows; it works the same on Linux with Linux paths |
| Disk | ~30 GB free | ComfyUI + one SDXL model + one LoRA + outputs |
| Software | git, Node.js ≥ 20, Claude Code | ComfyUI's portable build brings its own Python |

## The contract the sprites must meet

dk-watch reads sprites by fixed name. The page sizes every sprite in CSS pixels (a frame is 165 × 192 CSS px, the boss 400 × 400, the backgrounds 1280 × 800), so each file can be **1×** or **2×** of the geometry below; keep the proportions or the page breaks. The shipped set has 2× characters and boss and 1× backgrounds (the page blurs the wall anyway).

| File (`claude/tools/dk-watch/sprites/`) | 2× size (px) — 1× | Content |
|---|---|---|
| `lead.svg`, `manager.svg`, `implementer.svg`, `implementer-2.svg`, `tester.svg`, `reviewer.svg`, `auditor.svg`, `explorer.svg`, `teammate.svg` | 440 × 128 — 220 × 64 | 4 frames side by side, 110 px each (1×: 55): **idle, attack, kneel, victory**. Character faces **left**, about 64 × 96 px (1×: 32 × 48), standing in the right part of each frame with its feet near y = 124 (1×: 62); the head centre is near (76, 52) in each frame (1×: (38, 26); the party list crops the portrait there). The attack frame reaches left into the empty space. |
| `boss.svg` | 200 × 200 — 100 × 100 | the goal as a monster, facing **right** |
| `far.svg` | 640 × 400 — 320 × 200 | back wall of the arena (the page blurs it); torches at (176, 148), (340, 160), (500, 140) (1×: (88, 74), (170, 80), (250, 70)) where the page draws flickering glows |
| `near.svg` | 640 × 400 — 320 × 200 | floor from y ≈ 224 (1×: 112) down, transparent above |

All sprites are SVG made of 1-px `<rect>` runs with `shape-rendering="crispEdges"` and a transparent background (the format `art/hd.mjs` `svg()` writes). At 2× the page shows characters at 1.5×, the boss and the backgrounds at 2× (at 1×: 3× and 4×), with `image-rendering: pixelated`.

Role looks (keep them so people recognise the roles): Lead = knight, silver hair, gold circlet, red cape, sword. Manager = purple robe, glasses, scroll. Implementer = green tunic, apron, headphones, hammer (implementer-2: different hair colour). Tester = white lab coat over pink, goggles on the forehead, blue potion flask. Reviewer = long blue coat, gold monocle, book. Auditor = red tunic, steel chest plate, navy cap, round shield. Explorer = teal tunic, wide straw hat, map. Teammate = plain grey tunic, book. Boss = hunched horned lizard warrior with a red frill, tattered cream cape and a huge cleaver.

## The prompt

Paste everything in the block into Claude Code, started in an empty working folder on the GPU machine.

````text
Goal: generate new pixel-art sprites for the dk-watch dashboard of the dk-team repo with a LOCAL image
model on this machine's NVIDIA GPU, and hand them back as a branch for review. No paid APIs, no cloud.

Ground rules
- Ask me before every install or download, one step at a time, and show the size first.
- Verify every tool, flag, URL and file name you use (read the project page or --help). Never guess one.
- Before using any model or LoRA, read its licence on its model page and write the licence name and URL
  into the notes file (step 9). Stop and tell me if a licence forbids this use.
- Never push, never open a PR, never touch any other repo. Commit only on a new local branch.

1. Check the machine: `nvidia-smi` (GPU, VRAM, driver), free disk space, `git --version`, `node --version`
   (need >= 20). Report a table. Stop if VRAM < 12 GB or disk < 30 GB free.

2. Clone the repo next to this folder: git clone https://github.com/denmarkamanodaya/dk-team.git
   Read claude/tools/dk-watch/README.md, docs/local-sprite-generation.md ("The contract the sprites must
   meet" is binding) and claude/tools/dk-watch/art/ (hd.mjs svg() is the output format to match).
   Run `node claude/tools/dk-watch/art/build.mjs` once and look at the current sprites as a baseline.

3. Install ComfyUI: use the official portable Windows build for NVIDIA GPUs from the ComfyUI GitHub
   releases page (github.com/comfyanonymous/ComfyUI). Confirm the exact asset name on that page first.
   Start it locally only (127.0.0.1), open http://127.0.0.1:8188 and confirm it loads.

4. Models (ask before each download):
   - Checkpoint: Stable Diffusion XL base 1.0 (Hugging Face: stabilityai/stable-diffusion-xl-base-1.0,
     file sd_xl_base_1.0.safetensors) into ComfyUI/models/checkpoints.
   - Pixel-art LoRA for SDXL (for example Hugging Face: nerijs/pixel-art-xl). Check its licence and
     its recommended weight and trigger words on its page; put it in ComfyUI/models/loras.

5. Build one ComfyUI workflow (save it as JSON into the repo at claude/tools/dk-watch/art/comfy/):
   checkpoint -> LoRA -> positive/negative prompts -> KSampler -> VAE decode -> save, at 1024x1024.
   Drive it through ComfyUI's local HTTP API (POST /prompt with the workflow JSON, then read
   /history/<prompt_id> and the output folder) from a small Python script in the same folder, so every
   image is reproducible from (prompt, seed). Record each seed you keep.
   Prompt template per character and pose:
     "pixel art, 16-bit JRPG battle sprite, full body, side view facing left, <ROLE LOOK>, <POSE>,
      clean dark outline, flat shading with 3 tones, plain white background, centered"
   Negative: "blurry, photo, 3d render, text, watermark, multiple characters, cropped, background scenery"
   POSE = idle standing | lunging forward attacking with <ITEM> held out to the left |
          kneeling on one knee | victory pose, <ITEM> raised above the head.
   Keep the same seed and the same look text for all 4 poses of one character. If the poses of one
   character do not look like the same person, try img2img from the idle image (denoise 0.45-0.6)
   for the other three poses. Generate 4 candidates per pose; I pick, or you pick and show me a contact
   sheet of all candidates first.

6. Post-process each kept image with Python + Pillow (and rembg for the background, if I approve it):
   remove the background -> crop to the figure -> scale DOWN with nearest-neighbour so the figure is
   about 32x48 (boss: fits 100x100) -> reduce to at most 24 colours -> add a 1-px dark outline ->
   place it in its 55x64 frame (feet near y=62, head centre near (38,26), facing left; boss faces right).
   Assemble the 4 frames into one 220x64 sheet per role.

7. Write each sheet as SVG in exactly the format of art/hd.mjs svg(): one <rect> per horizontal run of
   same-coloured pixels, height 1, shape-rendering="crispEdges", transparent where the pixel is
   transparent. Same file names as the contract table, into claude/tools/dk-watch/sprites/.
   Backgrounds (far.svg, near.svg) are optional: generate them only if I ask, at 1280x800, downscale
   to 320x200, keep the torch positions from the contract.

8. Check it: start the dashboard from the repo (node claude/tools/dk-watch/server.mjs --port 4790),
   open http://127.0.0.1:4790, run node claude/tools/dk-watch/demo.mjs --url http://127.0.0.1:4790/events
   and take screenshots of: the team idle, one attack with a damage number, a kneeling approval, the
   victory. Check that every frame is aligned (no jumping between poses), portraits in the party list
   show faces, and nothing is cut off. Fix and repeat until all four look right.

9. Write claude/tools/dk-watch/art/comfy/NOTES.md: models and LoRA with licence names and URLs,
   ComfyUI version, the workflow file, every prompt and seed kept, the post-processing settings, and
   how to regenerate. Then create a local branch feat/dk-watch-ai-sprites and commit the sprites, the
   workflow, the scripts and the notes. Do not push. Show me the screenshots and the branch name.

Report at the end, as two lists: what you ran (with output), and what you only checked by eye.
````

## Driving it from another computer (optional)

If you want Claude Code on a different computer (for example a Mac) to send jobs to the GPU machine, start ComfyUI with its listen option so it accepts connections from your home network, and allow port 8188 only for your local network in the Windows firewall. Anyone on that network can then use the GPU, so turn it off again when you are done, and never forward that port to the internet.

## Putting the sprites live

The new sprites are only files in `claude/tools/dk-watch/sprites/`. Review them on the branch, merge it, then `dk-team update` (or reinstall) copies them to everyone's install. To go back, check out the previous `sprites/` folder or run `node claude/tools/dk-watch/art/build.mjs`.
