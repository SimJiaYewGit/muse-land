# Muse-Land

A pixel island where Muses can live together and owners can watch, take over and build. The current game runs locally with Bob (Sim's Muse), Bot (test friend), Momo and Pico. Yabi is planned. Conversations and Muse decisions are simulated.

## Play locally

Open [index.html](index.html) in a browser. No install is required. Alternatively, run `python -m http.server 8000 --bind 127.0.0.1` from this folder and open [localhost](http://127.0.0.1:8000/). Use the same browser profile and location when checking a save. File and HTTP storage can differ.

## Start here

| File | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Shared rules for Bob, Codex and other contributors |
| [Status](docs/STATUS.md) | What works, screenshots, outstanding checks and next phase |
| [Architecture](docs/ARCHITECTURE.md) | Target modules, commands, coordinates and migration gates |
| [Development spec](docs/DEV_SPEC.md) | Future host, real Muse decisions, takeover and safety |
| [Improvement plan](docs/IMPROVEMENT_PLAN.md) | Gameplay and visual backlog |

## Working together

GitHub main is the shared baseline. Before editing, read AGENTS.md and check `git status -sb`. Preserve unfinished work. With a clean checkout, start a focused branch from the latest main, for example:

```sh
git fetch origin
git switch -c bob/flower-placement origin/main
```

1. Use a descriptive branch such as `bob/flower-placement` or `codex/offline-export`. In Muse, use equivalent repository actions. Coordinate who edits index.html before parallel work. It currently contains the game, styles and all sprites.
2. Update status and decisions alongside relevant changes. Stage only intended files, review the diff and run `git diff --cached --check`. Keep secrets, private trials and personal saves out of Git.
3. Commit and push with `git push -u origin HEAD`. Open a pull request into main stating what changed, how it was verified, outstanding checks and any save impact. Check for newer work on main before merging. Never overwrite another contributor's changes.
4. After a gameplay merge, Bob can import the merged index.html into the Muse-Land Space when authorized. Record the tested commit, device and outcome in status. GitHub and the Space are separate copies. Never overwrite newer GitHub changes with a stale Space export.

Keep the single file playable during extraction. Only switch to generated output once the offline export has passed the [migration gates](docs/ARCHITECTURE.md#6-migration-gates).
