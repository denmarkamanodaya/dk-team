# dk-watch — see your agent team work, in the browser

A local dashboard for dk-agents runs, drawn as a **turn-based pixel-art battle**. Your agent team stands on the right of a torch-lit dungeon, the goal (the *Spec Wyrm*) on the left. Each agent is a hero with its role's look: Lead (crown, sword), Manager (robe, scroll), Implementer (headphones, hammer), Tester (goggles, flask), Reviewer (monocle, book), Auditor (cap, shield), Explorer (hat, map), anything else a grey Teammate. Hook events become moves: a finished tool call is a hit with a damage number, a failed one a **MISS**, each task a shield on the boss that breaks when the task completes, and **VICTORY** when every shield is broken. A HIT counter and total damage sit at the top left, the move in progress in a banner at the top, a hint at the top right (*Approve in the terminal*, *Your turn*), the SHOW menu bottom left, a battle log in the middle and the party list (portrait, status, damage, tools) bottom right. Select a hero or a party row to filter the log.

The server is dependency-free Node (≥ 20) and binds to `127.0.0.1` only. The page uses local pixel-art SVG sprites that the server serves itself and system fonts, so it makes no external requests. The 1280×800 stage scales to fit the window.

![dk-watch battle view](../../../docs/dk-watch-battle-hd2d.gif)

```
Claude Code hook events ──► hooks/h8-watch.mjs ──POST /events──► server.mjs ──SSE──► http://127.0.0.1:4777
```

## Run

```bash
dk-watch                # start in the background and open the page
dk-watch status | stop | restart | logs | demo | autostart | no-autostart
node @DK_TEAM@/tools/dk-watch/demo.mjs [--speed 2]                # play a made-up run into a running server
node @DK_TEAM@/tools/dk-watch/server.mjs --port 4800   # foreground, custom port
```

Open http://127.0.0.1:4777, or just run `dk-watch` (installed to ~/.local/bin by `dk-team install`) to start it in the background and open the page. Events are also appended to `$TMPDIR/dk-watch/events-<date>.jsonl` (`DK_WATCH_DIR` to change).

## Enable the hook (owner approval)

Run `dk-team install --hooks watch` (or `all`), then run `/hooks` in a Claude Code session to confirm. By hand: merge `@DK_TEAM@/hooks/watch-settings-snippet.json` into the `"hooks"` key of `~/.claude/settings.json`. It registers `h8-watch.mjs` on SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, PostToolUseFailure, SubagentStart, SubagentStop, TaskCreated, TaskCompleted, TeammateIdle, Notification and Stop.

The hook never blocks and never fails a tool call: it posts a summary with a 400 ms timeout and always exits 0, so a closed dashboard costs ~50 ms of node start-up per event. Turn it off with `DK_WATCH=0`, or `DK_HOOKS_DISABLE=h8` (or `1`/`all`).

## What is sent (privacy)

Only: event name, session id, agent id and type, tool name, a short detail (file **name** only, Bash description or first command line clipped to 100 chars, Grep pattern, Agent description), success flag, working-folder name, task subject, notification text. Never file contents, prompts, model output or full tool input. Local only.

## How events become a battle

| Event | Shown as |
|---|---|
| `PreToolUse` | the hero steps forward (attack frame); banner: agent · tool · file |
| `PostToolUse` | damage on the boss: Edit/Write 300–520, Bash 180–380, a test/lint/typecheck run 1000–1500 (gold critical), Read/Grep/Glob 80–200, Agent/Task 220–320, other 110–240. Fixed formula per event, flavour only |
| `PostToolUseFailure`, or `ok: false` | **MISS**; the HIT combo resets |
| `TaskCreated` / `TaskCompleted` | a shield appears / breaks (**BREAK!**); all broken = **VICTORY** |
| `Notification` (permission) | the hero kneels with **!**; hint: *Approve in the terminal* |
| `SubagentStop` | victory pose (item raised) |
| Lead `Stop` | *Defending* while a teammate is busy, else **YOUR TURN** |

Effects (damage numbers, bursts, banner, BREAK!) play only for live events, not for history loaded when the page opens.

## How roles are recognised

The hero's role comes from the agent type name: contains `manager`, `implementer`, `tester`, `auditor`, `reviewer` → that role; `Explore`/`Plan` → explorer; the main session (no agent id) → lead. Name new agents `dk-<role>` to get the right icon. Models shown on cards follow `skills/dk-agents/SKILL.md` §1.

## Files

| File | What |
|---|---|
| `server.mjs` | HTTP + SSE server, ring buffer of 5000 events, JSONL log, serves the sprites by allowlisted name |
| `index.html` | the battle view (no build step, no external requests) |
| `demo.mjs` | plays a made-up run into a running server (`dk-watch demo`) |
| `sprites/*.svg` | HD-2D pixel-art sprites made with a local image model (`art/comfy/`): one 4-frame sheet per role (idle, attack, kneel, victory; 110×128 px per frame, shown at 1.5×), `boss.svg` (200×200, shown at 2×), `far.svg` + `near.svg` (ruined colosseum under a red moon, 320×200, shown at 4×). The page sizes sprites in CSS pixels, so a 1× set (the code-drawn one) works too |
| `art/comfy/` | how the shipped sprites were made: ComfyUI workflows, `generate.py`, `postprocess.py`, `to-svg.mjs`, the kept picks and seeds (`picks.json`, `NOTES.md`) |
| `art/*.mjs` | the original code-drawn 1× sprites, kept as a dependency-free fallback (`node art/build.mjs` rewrites `sprites/` with them): shapes on a pixel grid, shaded from a distance field, dithered and outlined |
| `../../hooks/h8-watch.mjs` | the hook that sends summaries |
| `../../hooks/watch-settings-snippet.json` | settings to merge |
| `../../hooks/__tests__/h8-watch.test.mjs` | tests: no content leaks, exits 0 with no server, disable flag |

Richer sprites from a local image model: [docs/local-sprite-generation.md](../../../docs/local-sprite-generation.md).

## Ideas for later

- Per-agent token/cost counters from the transcript file at `SubagentStop`.
- A "round" timeline from the manager's verdicts (ACCEPT / REWORK / ESCALATE).
- macOS notification when a card turns "Needs you".
