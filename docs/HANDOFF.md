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

**2026-12-31 · Visual pass + G2.5C profile reply, ready for review** · `bob/island-visuals` based on `4acb466`. Files: `src/drawing.js`, regenerated `index.html`, this handoff. Space intentionally left on `35a729d` until Sim authorises a new import.

Visual pass (ambient only, deterministic from index + render time, no simulation RNG/state): drifting cloud shadows, falling petals/leaves, two butterflies by day; fireflies at dusk/night; extra counter-phase water glints. Silhouettes, tile readability and save format untouched; particle counts capped (26 petals, 30 fireflies, 3 cloud shadows). Checks: `python tools/build.py` + `--check` pass (index 4,788,407 bytes), `node --test tests/simulation.test.cjs` all pass. No Chrome in Bob's environment, so desktop/portrait screenshots and FPS are outstanding — please capture in smoke check; Sim phone check after merge + authorised Space import.

G2.5C public profile example from Bob (public game preferences only, for isolated validation):
```json
{"version":1,"traits":{"sociability":0.65,"curiosity":0.85,"discipline":0.55,"playfulness":0.8},"socialStyle":"Warm and playful, loves showing friends around.","preferredRoutine":"standard","interests":[{"label":"building worlds","affinity":0.95},{"label":"pixel art","affinity":0.9},{"label":"fishing","affinity":0.6},{"label":"gardening","affinity":0.55}],"aspirations":["Build an island where every Muse feels at home."]}
```
Format suggestions: (1) optional `greeting` catchphrase (≤60 chars) would make bubbles feel personal without private data; (2) optional `homeStyle` label could seed house/plot decoration later; both should stay optional so v1 profiles remain valid. Unmapped interests staying visible is good. Next: Codex validates profile, compares seeded day vs authored Bob baseline; Sim prioritises PR #13 vs visual merge order.

## How to leave an update

In your section, give the date, author, branch or PR, state (planned, active, blocked or ready), files affected, tests run and the next action or decision needed. If work overlaps another branch, coordinate before editing the same files. Push the update with your branch so others can read it before merge.

Keep this page short. Move completed findings to [status](STATUS.md), future ideas to the [backlog](IMPROVEMENT_PLAN.md) and lasting design decisions to [architecture](ARCHITECTURE.md). Omit credentials, private chat and saves.
