# How the dk-watch sprites were made

The sprites in `../../sprites/` were generated on 2026-12-05 with a local image model. No paid API or cloud service was used. This folder has everything needed to regenerate or change them.

## Models (all local, all Apache-2.0)

| Model | File | Licence |
|---|---|---|
| Qwen-Image 2512 (text-to-image) | `qwen_image_2512_fp8_e4m3fn.safetensors` | Apache-2.0, https://huggingface.co/Qwen/Qwen-Image-2512 |
| Qwen-Image-Edit 2509 (image edit) | `qwen_image_edit_2509_fp8_e4m3fn.safetensors` | Apache-2.0, https://huggingface.co/Qwen/Qwen-Image-Edit-2509 |
| Lightning LoRAs (8-step / 4-step) | `Qwen-Image-2512-Lightning-8steps-V1.0-bf16.safetensors`, `Qwen-Image-Edit-2509-Lightning-4steps-V1.0-bf16.safetensors` | Apache-2.0, https://huggingface.co/lightx2v/Qwen-Image-Lightning |
| Text encoder / VAE | `qwen_2.5_vl_7b_fp8_scaled.safetensors`, `qwen_image_vae.safetensors` | as above (Qwen) |

They ran in ComfyUI 0.45.0 (portable, PyTorch 2.14 cu130) on an RTX 5080 16 GB. Each image took about 20 s (text-to-image, 8 steps) or 10 s (edit, 4 steps) at 1024×1024.

This differs from the SDXL + Pixel Art XL route that `docs/local-sprite-generation.md` describes: an existing ComfyUI with these models was already on the machine. The edit model is also the main reason the set holds together. Every pose of a character is an edit of the same idle image, so face, outfit and colours stay the same across all four frames.

## Pipeline

1. `generate.py idle`: text-to-image (`workflow-t2i.json`), 4 seeds per role, from `prompts.json` (`style` + the role's `look`). Pick one idle per role.
2. `generate.py poses ROLE=<picked idle>`: the edit model (`workflow-edit.json`) makes `idle`, `attack`, `kneel` and `victory` from it, 4 seeds each (2 for idle). The idle frame is redone by the edit model too, so all four frames share one scale.
3. `generate.py variant implementer-2 POSE=<file> ...`: recolours each kept implementer frame (hair to ginger), so the two implementers match pose for pose.
4. `generate.py boss` and `generate.py scene` (1664×1040).
5. List the kept images in `picks.json`, then `postprocess.py` (Pillow + numpy; ComfyUI's embedded Python has both) and `node to-svg.mjs`.

Seeds are `7100 + i`. Every image ever generated is logged in `out/manifest.jsonl` (git-ignored). `lineage.jsonl` keeps the records of the shipped images and the images they were edited from: kind, prompt, seed, size and source.

## Post-processing (`postprocess.py`)

- **Cut-out:** flood-fill the near-white background from the image border (tolerance 42), drop enclosed pockets of the exact background colour, then erode the alpha by 1 px (11 px for the explorer, whose source has a light glow around the outline).
- **Downscale:** about 10× with detail kept. Dark lines are thickened first (a 5-px min filter blended in at 60%), then Lanczos, a binarised alpha, and a 1-px unsharp mask. Without the line step, faces turn into pale blobs.
- **Placement:** idle height 88 px. Feet on y = 124. The face (largest skin-coloured blob in the top 45%) goes at x = 72, so the head centre lands near (76, 52) where the party list crops the portrait. The attack frame is aligned on the feet instead. A frame that would leave the 110 px cell shrinks until it fits. `<pose>_scale` in `picks.json` corrects a pose the model drew bigger or smaller (lead: kneel 1.05, victory 1.1).
- **Palette:** 48 colours per character sheet, shared by its 4 frames, no dithering, then a 1-px outline as in `art/hd.mjs` (dark below the figure, a darkened neighbour colour elsewhere). Boss: 28 colours.
- **Backgrounds:** made at 1× (320×200), because the page blurs the wall and the floor reads well chunky. 24 colours and a 3-px mode filter on the palette indices keep the SVGs small. Braziers are drawn on the wall at the page's torch-glow points. The near layer is the same scene from y = 113 down, with a dithered top edge.

The output is SVG in exactly the `art/hd.mjs` `svg()` format: `to-svg.mjs` imports that function. File sizes: characters 390–580 KB, boss about 1 MB, far about 1.2 MB, near about 0.6 MB.

## Regenerate

```sh
# ComfyUI running on 127.0.0.1:8188 with the models above (or set COMFYUI_URL)
cd claude/tools/dk-watch/art/comfy
python generate.py idle --n 4                       # pick idles, then:
python generate.py poses lead=out/lead-idle/lead-idle_s7100.png --n 4
python generate.py boss --n 4 && python generate.py scene --n 4
# edit picks.json, then
<comfyui>/python_embeded/python.exe -I postprocess.py   # writes out/sheets/*.json + 4x previews
node to-svg.mjs                                         # writes ../../sprites/*.svg
```

To go back to the original code-drawn sprites: `node ../build.mjs`.

After changing `sprites/`, bump `SPRITE_V` at the top of the script in `../../index.html`. Browsers cache sprites for a day (the server sends `max-age=86400`), and the new version in the sprite URLs makes them fetch the new art right away.
