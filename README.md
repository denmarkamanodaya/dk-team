<div align="center">

# dk-team

**A Claude Code agent team that keeps working until your acceptance criteria pass, with a pixel-art battle dashboard to watch it.**

[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Linux-lightgrey)](#quick-start)
[![Node](https://img.shields.io/badge/node-%E2%89%A5%2020-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Claude Code](https://img.shields.io/badge/built%20for-Claude%20Code-D97757)](https://code.claude.com/docs)
[![Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)](#)
[![Local first](https://img.shields.io/badge/local--first-no%20push%20until%20you%20say-blue)](docs/usage.md#local-only-mode)
[![Last commit](https://img.shields.io/github/last-commit/denmarkamanodaya/dk-team/main)](https://github.com/denmarkamanodaya/dk-team/commits/main)

![dk-watch: the agent team fights the goal as a pixel-art turn-based battle](docs/dk-watch-battle.gif)

</div>

## Contents

- [What it is](#what-it-is)
- [Quick start](#quick-start)
- [Everyday use](#everyday-use)
- [The team](#the-team)
- [The dashboard](#the-dashboard)
- [Documentation](#documentation)
- [Contributing](#contributing)

## What it is

You give the lead one goal in plain words. A **manager** turns it into testable acceptance criteria, **implementers** build in parallel, a **tester** proves each criterion, a **reviewer** and an **auditor** check conventions and risk, and the manager decides **ACCEPT** or **REWORK**. It loops (up to 3 rounds) until the criteria pass.

Everything stays **on your machine**: the team commits on local branches and never pushes or opens a PR until you say so.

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

The Lead walks onto the dashboard, then each teammate as it joins. Something not working? Run `dk-team doctor` or see [Troubleshooting](docs/troubleshooting.md).

## Everyday use

| Type in Claude Code | What happens |
|---|---|
| `/dk-agents <goal>` | the full goal loop for that goal |
| `/dk-agents <profile> P1` | phase 1 of a planned project ([profiles](docs/usage.md#profiles)) |
| `/dk-review` | review the current branch against the conventions (read-only) |
| `/dk-dry` | duplication report (read-only) |

While it runs, the lead pauses between steps. The dashboard tells you when it needs you:

| You see | It means | You do |
|---|---|---|
| Heroes attacking, hint *Team turn* | the team is working | nothing |
| **YOUR TURN** over the Lead | the lead is waiting for your reply | answer in the terminal |
| A kneeling hero with **!**, hint *Approve in the terminal* | a permission prompt is open | approve or deny it in the terminal |
| **VICTORY** | every task is done | read the lead's summary |

All commands: [docs/usage.md](docs/usage.md).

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

## The dashboard

`dk-watch` is a small local web page (no dependencies, `127.0.0.1` only) that draws each run as a turn-based battle: your agents are the heroes, the goal is the boss. Tool calls land as hits, failed tools as misses, and each task is a shield that breaks when it is done.

![dk-watch still](docs/dashboard.png)

What everything on screen means, privacy, and commands: [docs/dashboard.md](docs/dashboard.md).

## Documentation

| Page | Read it for |
|---|---|
| [Install](docs/install.md) | requirements, install options, what goes where, update, uninstall |
| [Usage](docs/usage.md) | all commands, profiles, local-only mode, customising models and rules |
| [Dashboard](docs/dashboard.md) | the battle view explained, privacy, `dk-watch` commands |
| [Hooks](docs/hooks.md) | the guard hooks and the dashboard hook |
| [Troubleshooting](docs/troubleshooting.md) | common problems and fixes |
| [Local sprite generation](docs/local-sprite-generation.md) | richer dashboard art with a local image model on your own NVIDIA GPU |

## Contributing

`main` is protected: changes go through a pull request. Run `dk-team test` before opening one.
