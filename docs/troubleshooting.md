# Troubleshooting

[← README](../README.md)

Start with `dk-team doctor`: it checks Node, Claude Code, the installed files, the hooks and the dashboard.

| Symptom | Fix |
|---|---|
| `/agents` doesn't list the dk agents | Restart Claude Code. If you installed with `--dir <project>/.claude`, start Claude Code in that project. |
| `/hooks` doesn't list `h8-watch` | Restart Claude Code; run `dk-team doctor`. |
| Dashboard is empty | `dk-watch status`; make sure Claude Code was restarted after install. `dk-watch demo` checks the page itself. |
| Lead shows **YOUR TURN** | It finished and is waiting for you: answer in the terminal. |
| A hero kneels with **!** | A permission prompt is open: approve or deny it in the terminal. |
| Teammates are frozen | A new folder can show Claude Code's "trust this folder?" prompt in a teammate pane. Attach with the `tmux -L claude-swarm-… attach` line the lead prints and answer it. |
| `dk-team: command not found` | Add `export PATH="$HOME/.local/bin:$PATH"` to `~/.zshrc` / `~/.bashrc` and open a new terminal. |
| A push is refused | Local-only mode is on: push from your own terminal, or reinstall with `--allow-push` ([usage](usage.md#local-only-mode)). |
| Something went wrong after install | Backups are in `~/.claude/dk-team/backups/<time>/`. |
