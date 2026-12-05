# Usage

[← README](../README.md)

- [In Claude Code](#in-claude-code)
- [In the terminal](#in-the-terminal)
- [Local-only mode](#local-only-mode)
- [Profiles](#profiles)
- [Customising](#customising)

## In Claude Code

| You type | What happens |
|---|---|
| `/dk-agents <goal in plain words>` | full goal loop for that goal |
| `/dk-agents <profile> P1` | runs phase 1 of a planned project from its [profile](#profiles) |
| `/dk-agents <profile> P1 fresh` | same, but first cleans up an aborted run of that phase (saves a patch, removes the local worktree and branch) |
| `/dk-review` | review the current branch against the conventions (read-only) |
| `/dk-dry` | duplication report (read-only) |
| `/dk-new-unit <layer>/<area>/<name>` | scaffold a versioned unit |
| `/dk-bump <unit> "<change>"` | add `v<N+1>` to a shipped unit |

## In the terminal

```text
dk-team install [--dir DIR] [--hooks watch|guard|all|none] [--allow-push] [--yes]
dk-team update        git pull this repo and re-install with the same options
dk-team doctor        check node, Claude Code, files, hooks, dashboard
dk-team test          run the bundled test suites
dk-team uninstall     remove everything it installed (keeps your profiles and backups)
dk-team watch …       same as dk-watch …
dk-team version | help
```

`dk-watch` commands: [dashboard.md](dashboard.md#commands).

## Local-only mode

On by default. The team commits on local branches and runs every check locally; **it never pushes, opens PRs or triggers GitHub Actions** until you say "ship it". The installer also adds permission rules that block Claude from running `git push`, `gh pr create`, `gh pr merge` and `gh workflow run`. When you're ready, push yourself from your own terminal.

Turn the guard off with `dk-team install --allow-push`.

## Profiles

A profile turns a planned project into a one-line command (`/dk-agents myapp P1`). It's a markdown file in `~/.claude/dk-team/profiles/<name>.md` that names the repo, the phase files, what to read first, the local checks, the team template, the seams that break most often and your non-negotiables.

```bash
cp ~/.claude/dk-team/profiles/example.md ~/.claude/dk-team/profiles/myapp.md   # then edit it
```

Your own profiles are never overwritten by updates.

## Customising

- **Models:** change `model:` in `~/.claude/agents/dk-*.md` (`sonnet`, `opus`, `haiku` or a full model id). Or ask the lead to override one teammate for a single run.
- **Conventions:** edit the rule files in `~/.claude/dk-team/rules/`. They are injected by `dk-coding` and `dk-agents`.
- **Dashboard heroes:** the dashboard picks a role (and its sprite) from the agent name (`manager`, `implementer`, `tester`, `reviewer`, `auditor`, `explore`/`plan`), so name new agents `dk-<role>`. Anything else shows as a grey Teammate.
- Re-running `dk-team install` or `dk-team update` overwrites the bundled files (backups are kept); keep your changes in profiles, or fork the repo.
