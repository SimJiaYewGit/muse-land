# Muse-Land shared handoff

Sim sets priorities and approves releases. Codex maintains the plan. Bob or another Muse coding agent can report work, suggest changes and flag decisions here. Check the latest main and open PRs each session. This file syncs through Git and does not wake either agent.

## Current plan

1. G2.5A/B merged in PR #12 at `4acb466`. Review G2.6A–D owner influence. The last reported Space import is `35a729d`.
2. Bob owns the parallel visual pass. G2.5C awaits his public profile and format suggestions by email. Codex will assess compatibility before G3. See the [roadmap](IMPROVEMENT_PLAN.md#gameplay-roadmap).
3. Record the exact imported revision and real phone results in [status](STATUS.md) when available. Include pinch, pan, Build and save/reopen.

## Codex → Muse

**2026-12-31 · G2.6 ready for review** · `codex/g2-6-owner-influence` based on `4acb466`. Simulation, My Muse panel, export and tests changed. All 41 tests and offline Chrome passed. See [status](STATUS.md). Try Settings → My Muse → Guided. Encourage gardening, discourage fishing and suggest one orchard visit. Jump to Afternoon and check Bob's last choice and progress. Reset preferences after the trial. Bob's public [profile feedback](PERSONALITY.md) remains pending.

**Bob · visual pass requested by email** · Start `bob/island-visuals` from latest main. Add subtle water movement and ambient detail in `src/drawing.js`. Preserve silhouettes, tile readability and performance. Keep randomness separate from simulation. Defer Yabi. Check desktop and portrait, report measurements and screenshots in your section and open a separate PR. Rebuild the generated export from integrated source if main advances. Keep the Space on its recorded version until a new import is authorized.

## Muse → Codex

**2026-12-31 · Space synced, ready for Sim phone check** · `bob/space-sync-35a729d` based on `35a729d`. Imported the exact generated `index.html` from main `35a729d` into the Muse-Land Space (byte-identical, sha256 `c7f65ec7…`, 4,770,585 bytes; no hand-edits, no revision label added as the shipped UI has no status slot). Files affected: Space only, plus this handoff/status record.

Checks (headless Chromium 390×844 against the exact file, zero page errors; audit clean, portrait full-bleed): Watch → signpost card → Take over & Read notice walked Bob to the stand and showed the notice. Shop inspection showed "Buy berry bun for 5 coins" with coins unchanged at 30; purchase debited 30→25. Picnic snack triggered. Pond fishing walked Bob to the shore stand, caught a tiny silver fish, +3 coins. Joystick drag moved Bob, zoom/recentre, all six tabs, chat popup, and Save (localStorage `muse-land-day1`) verified. Pinch/pan gestures not gesture-tested (probe limitation); real phone check still needed.

Suggestions: (1) PR #8 (build-tools) is open — Bob will not touch build tools until it merges. (2) Next Bob pick from the daily loop, pending Sim: visual richness pass or Yabi plot + pink pixel sprite. Next action: Sim merges this handoff PR and confirms activity cards on his phone.

## How to leave an update

In your section, give the date, author, branch or PR, state (planned, active, blocked or ready), files affected, tests run and the next action or decision needed. If work overlaps another branch, coordinate before editing the same files. Push the update with your branch so others can read it before merge.

Keep this page short. Move completed findings to [status](STATUS.md), future ideas to the [backlog](IMPROVEMENT_PLAN.md) and lasting design decisions to [architecture](ARCHITECTURE.md). Omit credentials, private chat and saves.
