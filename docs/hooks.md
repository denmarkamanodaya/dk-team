# Hooks

[← README](../README.md)

| Hook | When | Does | Blocks? |
|---|---|---|---|
| `h8-watch` | every event | feeds the [dashboard](dashboard.md) | never |
| `h1-side-effects` | before edits | bans time/random/env/IO calls in pure layers | yes |
| `h2-layout` | before edits | bans `utils`/`helpers` files, cross-version imports, stale copies | yes |
| `h3-post-edit` | after edits | formats, runs version + DRY checks | warns |
| `h4-stop-gate` | when a turn ends | runs the checks on touched packages | once |
| `h5-bash-guard` | before shell commands | asks before pushes to main/develop, `--no-verify`, `terraform apply`, new deps | asks |
| `h6-frozen` | before edits | protects shipped version files | yes |
| `h7-rules-frontmatter` | after editing rule files | checks rule frontmatter | warns |

- `--hooks watch` (default) installs only `h8-watch`; `guard` installs h1–h7; `all` both. See [install options](install.md#install-options).
- Guard hooks (h1–h7) act only in repos that opt in with a `.dk-coding.json` file (or `scripts/check-versions.mjs`) at the root; elsewhere they do nothing. h5 and h7 apply everywhere.
- Turn hooks off for a while with `DK_HOOKS_DISABLE=1`, or a list such as `DK_HOOKS_DISABLE=h1,h8`. `DK_WATCH=0` turns off only the dashboard feed.
- Full details: `~/.claude/dk-team/hooks/README.md` after install ([source](../claude/hooks/README.md)).
