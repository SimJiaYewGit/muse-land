# Muse-Land

A pixel island where Muses can live together and owners can watch, take over and build. The current game runs locally with Bob (Sim's Muse), Bot (test friend), Momo and Pico. Yabi is planned. Conversations and Muse decisions are simulated.

## Try a friendship

In Watch during the day, open **Settings → Friends & discoveries → Visit Bot**. Let Bob finish the conversation and check his journal for astronomy. Visit again when both are free to see them plan a picnic. Switch resident tabs to compare their perspectives. Tapping a resident also opens an inspector with a journal shortcut.

Friendship, picnic counts and discoveries persist locally. Island Reset clears them. Owner preferences have their own reset. Research, clubs, voting and messages to owners are [future ideas](docs/IMPROVEMENT_PLAN.md#resident-led-development).

## Play locally

Open [index.html](index.html) in a browser. No install is required. Alternatively, run `python -m http.server 8000 --bind 127.0.0.1` from this folder and open [localhost](http://127.0.0.1:8000/). Use the same browser profile and location when checking a save. File and HTTP storage can differ.

In Watch, tap the pond, picnic blanket, signpost or shop, then use the activity button to take over Bob. In Takeover, tap a free activity or press E nearby to start it. Inspecting the shop shows the price. Only the purchase button orders a berry bun for 5 island coins. Steering cancels a pending walk.

In Build, select a flower, tree, sign, lamp or gift box and tap a tile to place it. Choose Erase to highlight the base of each decoration, then tap the highlighted tile. On desktop you can also right-click its base. Quick taps stay in Build without recentering the camera. Placement and removal save automatically in this browser.

Solid decorations must leave residents, entrances, the bridge and activity routes accessible. Flowers allow walking. If an older save already blocks a destination, remove the obstruction with Erase. New placements preserve access without changing existing saves.

## Start here

| File | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Shared rules for Bob, Codex and other contributors |
| [Shared handoff](docs/HANDOFF.md) | Current plan, active branches and updates between Sim, Codex and the Muse coding agent |
| [Status](docs/STATUS.md) | What works, screenshots, outstanding checks and next phase |
| [Architecture](docs/ARCHITECTURE.md) | Target modules, commands, coordinates and migration gates |
| [Development spec](docs/DEV_SPEC.md) | Future host, real Muse decisions, takeover and safety |
| [Gameplay roadmap](docs/IMPROVEMENT_PLAN.md#gameplay-roadmap) | G1–G5 milestones, responsibilities and visual backlog |

## Play as Bob

Choose **Take over** to steer with the joystick, keyboard or taps. Bob stops his current route and the other residents keep playing. Tap a resident to inspect who is driving. While you play, **Reply to Bot** opens a waiting question in chat. A reply is text only. It never accepts coins or creates a commitment. Ordinary chat leaves the question open.

Choose **Give Bob control**, Watch, Build or Asleep to hand back control. Bob also resumes after a minute without input or a 30-second gap in the game's heartbeat. A countdown appears during the final ten idle seconds. The digest summarizes chat activity, interactions and coin changes without copying your conversation. This is local simulation with one playable owner and no connection to a live Muse.

## Watch a day on the island

Tap a resident to compare **Doing** with **Routine**. Open **Settings → Island clock** to jump between periods. One uninterrupted day takes 16 minutes of active play. Reloading starts at 10 AM. Routines and the clock are session-only.

| Standard island hours | What to look for |
| --- | --- |
| 06:00–12:00 | The residents meet around the plaza and fountain, then explore. |
| 12:00–18:00 | Bob likes fishing, Bot reads notices, Momo visits the orchard and Pico enjoys the bridge. Low energy can prompt a picnic instead. |
| 18:00–21:00 | Residents head to their own doorsteps and stop autonomous building for the day. |
| 21:00–06:00 | Residents sleep and regain energy. Their homes have no interiors yet. |

Tap a resident to see their rhythm, interests and dream. Bob and Momo wake, head home and sleep 30 island minutes early. Pico does so 30 minutes late. Bot follows standard hours. Noon is shared. These are authored [demo profiles](docs/PERSONALITY.md). Dreams are descriptive. The offline simulation weighs interests, traits, company, needs, travel and recent outings when deciding what to do.

Try taking over Bob before jumping to Night. He stays under your control while the others head home. Release him to resume the current routine. The owner's **Asleep** switch separately controls digest behaviour.

## Guide your Muse

Open **Settings → My Muse** or tap Bob and choose **My Muse**. The local demo gives you one owner seat. Other residents' profiles are read-only.

1. Choose Guided for stronger influence, Companion for a balance (default), or Independent for a lighter nudge.
2. Adjust company, exploration and daily rhythm. Tap an interest to cycle through encourage (+), discourage (−) and neutral (○). Try encouraging gardening and discouraging fishing, then jump to Afternoon.
3. Suggest one or three visits to a destination. Only autonomous visits count. A goal lasts up to 16 minutes of active play, even if you change the island clock. A new goal replaces the old one.
4. Check **Last choice** for the reasons behind the latest autonomous outing. **Growing interests** shows new tastes from enjoyable visits.

Preferences save automatically in this browser separately from the island. Use **Reset preferences** to restore the original lifestyle and **Clear goal** to withdraw a suggestion. Resetting the island keeps your preferences. Goals, acquired interests and explanations disappear on reload. A suggestion cannot override spending, privacy or building rules.

## Build and verify

The root index.html is a generated standalone file. Play it without Python or internet access. To change it, edit the source, then run these commands from the repository root with Python 3.9+ (standard library only).

```sh
python tools/build.py
python tools/build.py --check
```

The second command verifies the checked-in bytes without modifying them. The builder validates placeholders, image and font signatures, notices and static resource references. No downloads occur during the build.

| Edit | Source |
| --- | --- |
| Layout and styling | src/page.html and src/island.css |
| Geography and resident identity | src/simulation/map.js and world.js |
| Public personality profiles, outing scores and social choices | src/simulation/personality.js |
| Owner preferences, goal progress and local settings | src/simulation/influence.js and src/guidance.js |
| Daily schedule, preferences and needs | src/simulation/routines.js and movement.js |
| Route planning and protected destinations | src/simulation/navigation.js |
| Scripted inbox, policy and digest outcomes | src/simulation/events.js |
| Command queue, permissions and event history | src/simulation/actions.js |
| Controller state, timeouts and handoff | src/simulation/control.js |
| Object interactions and placement | src/simulation/interaction.js |
| Simulation time, effects and render snapshots | src/simulation/tick.js |
| Camera and coordinate conversion | src/camera.js |
| Browser persistence, chat and digest display | src/storage.js and src/ui.js |
| Canvas and animation | src/drawing.js |
| Resident updates | src/simulation/movement.js |
| Input, takeover and inspector | src/controls.js |
| Session seed, startup and frame driver | src/bootstrap.js and src/loop.js |
| Tabs, overlays and drawer | src/shell.js |
| Atlases and portraits | assets/sprites/ |
| Embedded typefaces | [Font sources and notices](assets/fonts/README.md) |

The browser still assembles classic scripts in [build order](tools/build.py). The simulation can also run alone with a supplied seed and elapsed time. Run `node --test tests/simulation.test.cjs` with Node 18+ for headless replay, placement races, permissions, retries, takeover and timing checks.

Use Build to place or erase. Only one new object can occupy a tile, even if the first is a flower. In Takeover, moving away or releasing control cancels pending owner interactions. See the [local action contract](docs/ARCHITECTURE.md#local-action-contract) before adding a new controller or action.

For an optional browser check, use Node 18+ and a local Chrome or Chromium executable. Run `node tools/smoke.cjs "/path/to/chrome"`. The test copies only the export to a temporary directory, disables network access for that tab and uses a separate profile. It captures Watch, takeover and reply screenshots, tests touch steering and restores all six save fields. It also reports five seconds of Watch performance at each viewport. See the [baseline](docs/STATUS.md) for interpretation.

## Working together

Check the [handoff](docs/HANDOFF.md) on main and any active PR before starting. Changes made inside Muse become visible to other contributors when pushed to GitHub. When testing in a Space, record the exact revision imported.

GitHub main is the shared baseline. Before editing, read AGENTS.md and check `git status -sb`. Preserve unfinished work. With a clean checkout, start a focused branch from the latest main, for example:

```sh
git fetch origin
git switch -c bob/flower-placement origin/main
```

1. Use a descriptive branch such as `bob/flower-placement` or `codex/offline-export`. In Muse, use equivalent repository actions. Coordinate edits to shared source files. Rebuild index.html after integrating others' changes. If Python is unavailable, flag the branch for a rebuild before merge.
2. Update status and decisions alongside relevant changes. Stage only intended files, review the diff and run `git diff --cached --check`. Keep secrets, private trials and personal saves out of Git.
3. Commit and push with `git push -u origin HEAD`. Open a pull request into main stating what changed, how it was verified, outstanding checks and any save impact. Check for newer work on main before merging. Never overwrite another contributor's changes.
4. After a gameplay merge, Bob can import the merged index.html into the Muse-Land Space when authorized. Record the tested commit, device and outcome in status. GitHub and the Space are separate copies. Never overwrite newer GitHub changes with a stale Space export.

Commit the generated file alongside any changed inputs. Resolve conflicts in source first and regenerate the HTML. Record the real Space check before completing the [export migration gate](docs/ARCHITECTURE.md#6-migration-gates).
