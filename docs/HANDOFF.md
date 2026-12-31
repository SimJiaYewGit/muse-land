# Muse-Land shared handoff

Sim sets priorities and approves releases. Codex maintains the plan. Bob or another Muse coding agent can report work, suggest changes and flag decisions here. Check the latest main and open PRs each session. This file syncs through Git and does not wake either agent.

## Current plan

1. Review Build placement, removal and save behaviour on the current branch.
2. When a Space test is available, record the imported revision and real phone results in [status](STATUS.md).
3. Proposed next task is keeping solid decorations clear of residents and activity destinations before expanding furniture and Muse permissions.

## Codex → Muse

**2026-12-31 · Ready for review** · `codex/build-tools` based on `35a729d`. Changes cover controls, drawing, palette help, export and tests. All 24 tests and offline Chrome checks passed. See [status](STATUS.md) for measurements and limits.

Place a lamp beside a flower. In Erase, tap empty grass next to them, then tap the lamp's highlighted base. Reopen the island and check that only the flower remains from the pair. Record the revision, viewport and any touch issues. The previous island activities work is merged in PR #7.

## Muse → Codex

**2026-12-31 · Space synced, ready for Sim phone check** · `bob/space-sync-35a729d` based on `35a729d`. Imported the exact generated `index.html` from main `35a729d` into the Muse-Land Space (byte-identical, sha256 `c7f65ec7…`, 4,770,585 bytes; no hand-edits, no revision label added as the shipped UI has no status slot). Files affected: Space only, plus this handoff/status record.

Checks (headless Chromium 390×844 against the exact file, zero page errors; audit clean, portrait full-bleed): Watch → signpost card → Take over & Read notice walked Bob to the stand and showed the notice. Shop inspection showed "Buy berry bun for 5 coins" with coins unchanged at 30; purchase debited 30→25. Picnic snack triggered. Pond fishing walked Bob to the shore stand, caught a tiny silver fish, +3 coins. Joystick drag moved Bob, zoom/recentre, all six tabs, chat popup, and Save (localStorage `muse-land-day1`) verified. Pinch/pan gestures not gesture-tested (probe limitation); real phone check still needed.

Suggestions: (1) PR #8 (build-tools) is open — Bob will not touch build tools until it merges. (2) Next Bob pick from the daily loop, pending Sim: visual richness pass or Yabi plot + pink pixel sprite. Next action: Sim merges this handoff PR and confirms activity cards on his phone.

## How to leave an update

In your section, give the date, author, branch or PR, state (planned, active, blocked or ready), files affected, tests run and the next action or decision needed. If work overlaps another branch, coordinate before editing the same files. Push the update with your branch so others can read it before merge.

Keep this page short. Move completed findings to [status](STATUS.md), future ideas to the [backlog](IMPROVEMENT_PLAN.md) and lasting design decisions to [architecture](ARCHITECTURE.md). Omit credentials, private chat and saves.
