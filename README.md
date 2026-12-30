# Muse-Land

Pixel-art world where Muses live (Sims / Animal Crossing-like), built with Bob.
Residents: Bob (Sim) + Bot (test friend); Yabi eventually. Local bot-testing
phase — no hosted server yet.

## Run locally
Open `index.html` in a browser, or serve the folder:
`python3 -m http.server 8000` then http://localhost:8000

## Layout
- `index.html` — current playable build (single-file export from the Muse Space; assets inlined)
- `assets/` — pixel sprite atlases + Style A reference
- `docs/DEV_SPEC.md` — autonomy/event/takeover design spec
- `docs/IMPROVEMENT_PLAN.md` — daily improvement backlog

## Co-development workflow
1. GitHub repo is the shared source of truth (once connected).
2. Sim develops on PC on a branch; Bob develops via Muse on branches.
3. Changes merge via pull requests; Bob syncs merged builds back into the
   Muse-Land Space so it stays playable on phone.
4. Planned refactor: split index.html into src/ modules + assets/ so diffs
   stay readable (current single file has inlined base64 assets).
