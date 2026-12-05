# Install

[← README](../README.md)

- [Requirements](#requirements)
- [Install](#install-1)
- [Install options](#install-options)
- [Check it worked](#check-it-worked)
- [What gets installed where](#what-gets-installed-where)
- [Update](#update)
- [Uninstall](#uninstall)

## Requirements

| Need | Why | Get it |
|---|---|---|
| [Claude Code](https://code.claude.com/docs) | runs the agents | `curl -fsSL https://claude.ai/install.sh \| bash` |
| Node.js ≥ 20 | hooks, dashboard, installer | [nodejs.org](https://nodejs.org) or `brew install node` |
| git | worktrees for parallel implementers | preinstalled on macOS (Xcode CLT) / your package manager |
| tmux (optional) | split panes for teammates | `brew install tmux` / `apt install tmux` |

macOS and Linux.

## Install

One line:

```bash
curl -fsSL https://raw.githubusercontent.com/denmarkamanodaya/dk-team/main/install.sh | bash
```

Or from a clone (also works for a private fork):

```bash
git clone https://github.com/denmarkamanodaya/dk-team.git ~/.dk-team
~/.dk-team/install.sh
```

The installer shows what it will do and asks once. It also puts two commands in `~/.local/bin`: **`dk-team`** and **`dk-watch`**. If that folder isn't on your `PATH`, it prints the line to add.

## Install options

Pass them to `install.sh` or `dk-team install`.

| Option | Default | Meaning |
|---|---|---|
| `--dir DIR` | `~/.claude` | Where to install. `~/.claude` = every project. A project's `.claude` folder scopes it to that folder. |
| `--hooks MODE` | `watch` | `watch` = dashboard feed only (never blocks). `guard` = dk-coding guard hooks. `all` = both. `none`. |
| `--allow-push` | off | Don't add the local-only rules (see [local-only mode](usage.md#local-only-mode)). |
| `--yes` | off | Don't ask. |

## Check it worked

1. Run `dk-team doctor`.
2. Restart Claude Code (settings are read at start).
3. Type `/agents`: you should see `dk-manager`, `dk-implementer`, `dk-tester`, `dk-reviewer`, `dk-auditor`.
4. Type `/hooks`: you should see `h8-watch`.

## What gets installed where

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

## Update

```bash
dk-team update
```

Pulls this repo and re-installs with the same options. Bundled files are overwritten (backups are kept); your profiles are not.

## Uninstall

```bash
dk-team uninstall
```

Removes the agents, skills, hooks, dashboard, commands and the settings entries it added. Your own settings, profiles and backups stay.
