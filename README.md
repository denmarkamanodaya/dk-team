<div align="center">

# dk-team

**A Claude Code agent team that keeps working until your acceptance criteria pass, with an HD-2D pixel-art battle dashboard to watch it.**

[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Linux-lightgrey)](#quick-start)
[![Node](https://img.shields.io/badge/node-%E2%89%A5%2020-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Claude Code](https://img.shields.io/badge/built%20for-Claude%20Code-D97757)](https://code.claude.com/docs)
[![Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)](#reference)
[![Local first](https://img.shields.io/badge/local--first-no%20push%20until%20you%20say-blue)](#reference)
[![Last commit](https://img.shields.io/github/last-commit/denmarkamanodaya/dk-team/main)](https://github.com/denmarkamanodaya/dk-team/commits/main)

![dk-watch: the agent team fights the goal as an HD-2D pixel-art turn-based battle](docs/dk-watch-battle-hd2d.gif)

**New in 1.1:** HD-2D JRPG-style heroes, boss and arena, made with a free local image model. [How the art was made](#the-dashboard).

</div>

## Contents

| Start here | Then | Look up |
|---|---|---|
| [What it is](#what-it-is) | [The team](#the-team) | [Reference](#reference): install options, commands, local-only mode, profiles, customising, hooks, update and uninstall |
| [Quick start](#quick-start) | [The dashboard](#the-dashboard) | [Troubleshooting](#troubleshooting) |
| [Everyday use](#everyday-use) | | [Contributing](#contributing) |

Sections marked ▸ are folded: click to open them.

---

## What it is

You give the lead one goal in plain words. A **manager** turns it into testable acceptance criteria, **implementers** build in parallel, a **tester** proves each criterion, a **reviewer** and an **auditor** check conventions and risk, and the manager decides **ACCEPT** or **REWORK**. It loops (up to 3 rounds) until the criteria pass.

Everything stays **on your machine**: the team commits on local branches and never pushes or opens a PR until you say so.

---

## Quick start

You need [Claude Code](https://code.claude.com/docs), Node.js 20 or newer, and git, on macOS or Linux.

**1. Install**

```bash
curl -fsSL https://raw.githubusercontent.com/denmarkamanodaya/dk-team/main/install.sh | bash
```

The installer shows what it will do and asks once. If it says `~/.local/bin` is not on your `PATH`, add the line it prints.

**2. Start the dashboard**

```bash
dk-watch          # opens http://127.0.0.1:4777
dk-watch demo     # optional: watch a made-up run, no Claude session needed
```

**3. Start (or restart) Claude Code in your project**

```bash
cd ~/code/myapp && claude
```

**4. Give the team a goal**

```text
/dk-agents Add CSV export to the reports page, with tests.
```

The Lead walks onto the dashboard, then each teammate as it joins. Something not working? Run `dk-team doctor` or see [Troubleshooting](#troubleshooting).

---

## Everyday use

| Type in Claude Code | What happens |
|---|---|
| `/dk-agents <goal>` | the full goal loop for that goal |
| `/dk-agents <profile> P1` | phase 1 of a planned project (see *Profiles* in [Reference](#reference)) |
| `/dk-review` | review the current branch against the conventions (read-only) |
| `/dk-dry` | duplication report (read-only) |

While it runs, the lead pauses between steps. The dashboard tells you when it needs you:

| You see | It means | You do |
|---|---|---|
| Heroes attacking, hint *Team turn* | the team is working | nothing |
| **YOUR TURN** over the Lead | the lead is waiting for your reply | answer in the terminal |
| A kneeling hero with **!**, hint *Approve in the terminal* | a permission prompt is open | approve or deny it in the terminal |
| **VICTORY** | every task is done | read the lead's summary |

---

## The team

| Role | Agent | Model | Edits code? | Job |
|---|---|---|---|---|
| Lead | your Claude Code session | your session's | only to integrate | talks to you, runs the loop, commits locally after ACCEPT |
| Manager | `dk-manager` | Opus | no | makes criteria testable, cuts tasks, judges each round |
| Implementer | `dk-implementer` | Sonnet | its task only | builds one task, runs the checks, reports evidence |
| Tester | `dk-tester` | Sonnet | tests only | maps every criterion to a check, runs the suites |
| Reviewer | `dk-reviewer` | Sonnet | no | coding conventions and repo checks |
| Auditor | `dk-auditor` | Opus | no | security, privacy, licences, cost, production safety |

```text
goal ─► manager plans ─► implementers build ─► tester proves ─► reviewer + auditor check
   ▲                                                                          │
   └──────────── REWORK (numbered fix list, max 3 rounds) ◄── manager verdict ┘
                                         ACCEPT ─► lead commits locally ─► you decide when to ship
```

Also included: the **dk-coding** conventions (hexagonal architecture, strict DRY, versioned units, typed errors, tests) as skills and rule files, plus `/dk-new-unit` and `/dk-bump`.

---

## The dashboard

`dk-watch` is a small local web page (no dependencies, `127.0.0.1` only) that draws each run as a turn-based battle: your agents are the heroes on the right, the goal is the boss (the *Spec Wyrm*) on the left. Tool calls land as hits, failed tools as misses, and each task is a shield that breaks when it is done.

The art is HD-2D pixel art in the style of 16-bit JRPG battles: detailed heroes that attack, kneel and celebrate, a horned lizard warlord as the boss, and a ruined colosseum under a red moon. It was all made on a local GPU with a free image model, and the prompts, seeds and scripts are in the repo ([how it was made](claude/tools/dk-watch/art/comfy/NOTES.md)).

![dk-watch still: the party attacks the Spec Wyrm in the ruined colosseum](docs/dashboard-hd2d.png)

![The party in HD-2D: every hero in its idle, attack, kneel and victory pose, and the boss](docs/dk-watch-heroes-hd2d.png)

<details>
<summary><b>What you see on screen</b></summary>

<br>

| On screen | Comes from |
|---|---|
| A hero per agent: Lead (silver-haired knight, gold circlet, sword, red cape), Manager (grey-bearded mage, purple robe, scroll), Implementer (headphones, apron, hammer; a second one has ginger hair), Tester (lab coat, goggles, blue flask), Reviewer (blue coat, monocle, book), Auditor (cap, steel plate, round shield), Explorer (straw hat, map), anyone else a grey-tunic Teammate | the agent type (`dk-<role>`); the main session is the Lead |
| **Damage number** on the boss, with a burst | a finished tool call: edits and writes hit hard, reads and searches lightly, a passing test run is a gold **critical hit** |
| **MISS** | a failed tool call (also resets the combo) |
| **HIT** and **TOTAL** (top left) | successful tool calls in a row, and all damage dealt |
| Banner (top centre) | the move in progress: agent, tool and file |
| Hint (top right) | what the run needs from you, if anything |
| **Shields** over the boss, **BREAK!** | one shield per task; a completed task breaks it. All broken = **VICTORY** |
| Party list (bottom right) | portrait, status, damage and tools per agent; select a row or a hero to filter the battle log |
| SHOW menu (bottom left) | **Active now** (last hour), **Everything** (since the server started), or one lead session |

Damage numbers are flavour (a fixed formula per tool type), not a measure of work. Without tasks the boss's HP bar only shows damage dealt. The exact event-to-effect mapping is in [the dk-watch README](claude/tools/dk-watch/README.md#how-events-become-a-battle).

</details>

<details>
<summary><b>Reading a hero's pose</b></summary>

<br>

| Hero pose | Status |
|---|---|
| steps forward, attacking | working |
| kneels with **!** | needs your approval: answer the prompt in the terminal |
| raises its item, hopping | done and reported |
| bobs in place | idle |
| Lead with **YOUR TURN** | the lead is waiting for your reply |
| Lead standing back (*Defending*) | the lead is waiting for teammates |

Agent Teams teammates (their own Claude sessions in tmux or worktrees) show as teammates, never as extra leads.

</details>

<details>
<summary><b>Dashboard commands</b></summary>

<br>

```bash
dk-watch | dk-watch status | dk-watch stop | dk-watch restart | dk-watch logs
dk-watch demo                                  # play a made-up run
dk-watch autostart | dk-watch no-autostart     # launchd on macOS, systemd --user on Linux
```

</details>

<details>
<summary><b>Privacy</b></summary>

<br>

The hook sends only event names, agent ids and types, tool names and a short detail (a file *name*, a command description, a search pattern). Never file contents, prompts or model output. Nothing leaves your machine. Events are also written to `$TMPDIR/dk-watch/events-<date>.jsonl`.

</details>

<details>
<summary><b>The art</b></summary>

<br>

The sprites are HD-2D pixel art made with a free, local image model (Qwen-Image in ComfyUI, no paid API). Each hero is one character edited into four poses, so it looks the same in every frame. The workflows, prompts, seeds and scripts are in `claude/tools/dk-watch/art/comfy/` ([how they were made](claude/tools/dk-watch/art/comfy/NOTES.md)). To make your own set on your NVIDIA GPU, paste the prompt in [docs/local-sprite-generation.md](docs/local-sprite-generation.md) into Claude Code on that machine. The original code-drawn sprites are kept as a dependency-free fallback: `node claude/tools/dk-watch/art/build.mjs` brings them back.

</details>

---

## Reference

<details>
<summary><b>Requirements</b></summary>

<br>

| Need | Why | Get it |
|---|---|---|
| [Claude Code](https://code.claude.com/docs) | runs the agents | `curl -fsSL https://claude.ai/install.sh \| bash` |
| Node.js ≥ 20 | hooks, dashboard, installer | [nodejs.org](https://nodejs.org) or `brew install node` |
| git | worktrees for parallel implementers | preinstalled on macOS (Xcode CLT) / your package manager |
| tmux (optional) | split panes for teammates | `brew install tmux` / `apt install tmux` |

</details>

<details>
<summary><b>Install from a clone, and install options</b></summary>

<br>

From a clone (also works for a private fork):

```bash
git clone https://github.com/denmarkamanodaya/dk-team.git ~/.dk-team
~/.dk-team/install.sh
```

Options, for `install.sh` or `dk-team install`:

| Option | Default | Meaning |
|---|---|---|
| `--dir DIR` | `~/.claude` | Where to install. `~/.claude` = every project. A project's `.claude` folder scopes it to that folder. |
| `--hooks MODE` | `watch` | `watch` = dashboard feed only (never blocks). `guard` = dk-coding guard hooks. `all` = both. `none`. |
| `--allow-push` | off | Don't add the local-only rules (see *Local-only mode* below). |
| `--yes` | off | Don't ask. |

The installer also puts two commands in `~/.local/bin`: **`dk-team`** and **`dk-watch`**.

**Check it worked:** run `dk-team doctor`, restart Claude Code, then type `/agents` (you should see `dk-manager`, `dk-implementer`, `dk-tester`, `dk-reviewer`, `dk-auditor`) and `/hooks` (you should see `h8-watch`).

</details>

<details>
<summary><b>All commands</b></summary>

<br>

In Claude Code:

| You type | What happens |
|---|---|
| `/dk-agents <goal in plain words>` | full goal loop for that goal |
| `/dk-agents <profile> P1` | runs phase 1 of a planned project from its profile |
| `/dk-agents <profile> P1 fresh` | same, but first cleans up an aborted run of that phase (saves a patch, removes the local worktree and branch) |
| `/dk-review` | review the current branch against the conventions (read-only) |
| `/dk-dry` | duplication report (read-only) |
| `/dk-new-unit <layer>/<area>/<name>` | scaffold a versioned unit |
| `/dk-bump <unit> "<change>"` | add `v<N+1>` to a shipped unit |

In the terminal:

```text
dk-team install [--dir DIR] [--hooks watch|guard|all|none] [--allow-push] [--yes]
dk-team update        git pull this repo and re-install with the same options
dk-team doctor        check node, Claude Code, files, hooks, dashboard
dk-team test          run the bundled test suites
dk-team uninstall     remove everything it installed (keeps your profiles and backups)
dk-team watch …       same as dk-watch …
dk-team version | help
```

</details>

<details>
<summary><b>Local-only mode</b></summary>

<br>

On by default. The team commits on local branches and runs every check locally; **it never pushes, opens PRs or triggers GitHub Actions** until you say "ship it". The installer also adds permission rules that block Claude from running `git push`, `gh pr create`, `gh pr merge` and `gh workflow run`. When you're ready, push yourself from your own terminal.

Turn the guard off with `dk-team install --allow-push`.

</details>

<details>
<summary><b>Profiles</b></summary>

<br>

A profile turns a planned project into a one-line command (`/dk-agents myapp P1`). It's a markdown file in `~/.claude/dk-team/profiles/<name>.md` that names the repo, the phase files, what to read first, the local checks, the team template, the seams that break most often and your non-negotiables.

```bash
cp ~/.claude/dk-team/profiles/example.md ~/.claude/dk-team/profiles/myapp.md   # then edit it
```

Your own profiles are never overwritten by updates.

</details>

<details>
<summary><b>Customising</b></summary>

<br>

- **Models:** change `model:` in `~/.claude/agents/dk-*.md` (`sonnet`, `opus`, `haiku` or a full model id). Or ask the lead to override one teammate for a single run.
- **Conventions:** edit the rule files in `~/.claude/dk-team/rules/`. They are injected by `dk-coding` and `dk-agents`.
- **Dashboard heroes:** the dashboard picks a role (and its sprite) from the agent name (`manager`, `implementer`, `tester`, `reviewer`, `auditor`, `explore`/`plan`), so name new agents `dk-<role>`. Anything else shows as a grey Teammate.
- Re-running `dk-team install` or `dk-team update` overwrites the bundled files (backups are kept); keep your changes in profiles, or fork the repo.

</details>

<details>
<summary><b>Hooks</b></summary>

<br>

| Hook | When | Does | Blocks? |
|---|---|---|---|
| `h8-watch` | every event | feeds the dashboard | never |
| `h1-side-effects` | before edits | bans time/random/env/IO calls in pure layers | yes |
| `h2-layout` | before edits | bans `utils`/`helpers` files, cross-version imports, stale copies | yes |
| `h3-post-edit` | after edits | formats, runs version + DRY checks | warns |
| `h4-stop-gate` | when a turn ends | runs the checks on touched packages | once |
| `h5-bash-guard` | before shell commands | asks before pushes to main/develop, `--no-verify`, `terraform apply`, new deps | asks |
| `h6-frozen` | before edits | protects shipped version files | yes |
| `h7-rules-frontmatter` | after editing rule files | checks rule frontmatter | warns |

- `--hooks watch` (default) installs only `h8-watch`; `guard` installs h1–h7; `all` both.
- Guard hooks (h1–h7) act only in repos that opt in with a `.dk-coding.json` file (or `scripts/check-versions.mjs`) at the root; elsewhere they do nothing. h5 and h7 apply everywhere.
- Turn hooks off for a while with `DK_HOOKS_DISABLE=1`, or a list such as `DK_HOOKS_DISABLE=h1,h8`. `DK_WATCH=0` turns off only the dashboard feed.
- Full details: [claude/hooks/README.md](claude/hooks/README.md) (installed to `~/.claude/dk-team/hooks/`).

</details>

<details>
<summary><b>What gets installed where</b></summary>

<br>

With the default `--dir ~/.claude`:

```text
~/.claude/
├── agents/        dk-manager, dk-implementer, dk-tester, dk-reviewer, dk-auditor
├── skills/        dk-agents, dk-coding, dk-review, dk-dry, dk-new-unit, dk-bump
├── settings.json  hook entries + local-only deny rules merged in (your own entries are kept)
└── dk-team/
    ├── rules/     core + stack convention files (injected by the skills, not auto-loaded)
    ├── hooks/     h1–h8 + tests
    ├── tools/     dk-watch dashboard
    ├── profiles/  example.md + yours
    ├── backups/   settings.json and any file it replaced, per install
    └── manifest.txt, install.conf
~/.local/bin/      dk-team, dk-watch
```

Repo layout: `claude/` is the bundle (paths inside use `@DK_HOME@` / `@DK_TEAM@`, filled in at install), `bin/` holds the two commands, `profiles/` the example profile.

</details>

<details>
<summary><b>Update and uninstall</b></summary>

<br>

```bash
dk-team update      # pulls this repo and re-installs with the same options (backups kept, profiles untouched)
dk-team uninstall   # removes agents, skills, hooks, dashboard, commands and the settings entries it added
```

Uninstall keeps your own settings, profiles and backups.

</details>

---

## Troubleshooting

Start with `dk-team doctor`: it checks Node, Claude Code, the installed files, the hooks and the dashboard.

<details>
<summary><b>Common problems and fixes</b></summary>

<br>

| Symptom | Fix |
|---|---|
| `/agents` doesn't list the dk agents | Restart Claude Code. If you installed with `--dir <project>/.claude`, start Claude Code in that project. |
| `/hooks` doesn't list `h8-watch` | Restart Claude Code; run `dk-team doctor`. |
| Dashboard is empty | `dk-watch status`; make sure Claude Code was restarted after install. `dk-watch demo` checks the page itself. |
| Lead shows **YOUR TURN** | It finished and is waiting for you: answer in the terminal. |
| A hero kneels with **!** | A permission prompt is open: approve or deny it in the terminal. |
| Teammates are frozen | A new folder can show Claude Code's "trust this folder?" prompt in a teammate pane. Attach with the `tmux -L claude-swarm-… attach` line the lead prints and answer it. |
| `dk-team: command not found` | Add `export PATH="$HOME/.local/bin:$PATH"` to `~/.zshrc` / `~/.bashrc` and open a new terminal. |
| A push is refused | Local-only mode is on: push from your own terminal, or reinstall with `--allow-push`. |
| Something went wrong after install | Backups are in `~/.claude/dk-team/backups/<time>/`. |

</details>

---

## Contributing

`main` is protected: changes go through a pull request. Run `dk-team test` before opening one.
