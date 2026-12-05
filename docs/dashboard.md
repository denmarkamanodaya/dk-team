# Dashboard (dk-watch)

[← README](../README.md)

- [Start it](#start-it)
- [What you see](#what-you-see)
- [Reading a run](#reading-a-run)
- [Commands](#commands)
- [Privacy](#privacy)
- [Art](#art)

A small local web page (Node, no dependencies, binds to `127.0.0.1` only) that draws each run as a **turn-based pixel-art battle**: your agent team on the right, the goal as a boss (the *Spec Wyrm*) on the left, in a torch-lit dungeon.

![dk-watch battle view](dk-watch-battle.gif)

## Start it

```bash
dk-watch            # starts in the background and opens http://127.0.0.1:4777
dk-watch demo       # play a made-up run, no Claude session needed
```

Then start (or restart) Claude Code: every session that has the `h8-watch` hook appears on its own.

## What you see

| On screen | Comes from |
|---|---|
| A hero per agent: Lead (crown, sword), Manager (robe, scroll), Implementer (headphones, hammer), Tester (goggles, flask), Reviewer (monocle, book), Auditor (cap, shield), Explorer (hat, map), anyone else a grey Teammate | the agent type (`dk-<role>`); the main session is the Lead |
| **Damage number** on the boss, with a burst | a finished tool call: edits and writes hit hard, reads and searches lightly, a passing test run is a gold **critical hit** |
| **MISS** | a failed tool call (also resets the combo) |
| **HIT** and **TOTAL** (top left) | successful tool calls in a row, and all damage dealt |
| Banner (top centre) | the move in progress: agent, tool and file |
| Hint (top right) | what the run needs from you, if anything |
| **Shields** over the boss, **BREAK!** | one shield per task; a completed task breaks it. All broken = **VICTORY** |
| Party list (bottom right) | portrait, status, damage and tools per agent; select a row or a hero to filter the battle log |
| SHOW menu (bottom left) | **Active now** (last hour), **Everything** (since the server started), or one lead session |

Damage numbers are flavour (a fixed formula per tool type), not a measure of work. Without tasks the boss's HP bar only shows damage dealt. The exact event-to-effect mapping is in [the dk-watch README](../claude/tools/dk-watch/README.md#how-events-become-a-battle).

## Reading a run

| Hero pose | Status |
|---|---|
| steps forward, attacking | working |
| kneels with **!** | needs your approval: answer the prompt in the terminal |
| raises its item, hopping | done and reported |
| bobs in place | idle |
| Lead with **YOUR TURN** | the lead is waiting for your reply |
| Lead standing back (*Defending*) | the lead is waiting for teammates |

Agent Teams teammates (their own Claude sessions in tmux or worktrees) show as teammates, never as extra leads.

## Commands

```bash
dk-watch | dk-watch status | dk-watch stop | dk-watch restart | dk-watch logs
dk-watch demo                                  # play a made-up run
dk-watch autostart | dk-watch no-autostart     # launchd on macOS, systemd --user on Linux
```

## Privacy

The hook sends only event names, agent ids and types, tool names and a short detail (a file *name*, a command description, a search pattern). Never file contents, prompts or model output. Nothing leaves your machine. Events are also written to `$TMPDIR/dk-watch/events-<date>.jsonl`.

## Art

The sprites are pixel art drawn by code in `claude/tools/dk-watch/art/` (`node build.mjs` rebuilds them). For richer sprites made with a local image model on your own GPU, see [local-sprite-generation.md](local-sprite-generation.md).
