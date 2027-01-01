# Muse-Land implementation status

## G3 and E1 · Local social life · 2027-01-01

Build `5e1b386` combines main `cd3f26b` (PR #13) with Bob’s visual pass `49a7651` (PR #14). Visits, directional friendship, shared picnic arrivals and interest discoveries persist as journal summaries. In a fresh default-seed test Bob learned astronomy from Bot at 14/100, then they completed a picnic on their second visit. Additional tests cover interruption, stale commands, replay, preference changes, malformed snapshots and preserving future versions. No live Muse or external research ran.

All 47 simulation and adapter tests and the standalone export check passed. Offline Windows Chrome passed gameplay, journal visit and reload, with desktop and emulated portrait layout checks. Final five-second Watch samples averaged 60 FPS with zero gaps over 50 ms. P95 frame interval/work measured 16.8/1.2 ms at 390 × 844 and 16.7/1.2 ms at 1440 × 900. One earlier portrait run had a single gap over 50 ms. Physical phone and Space remain unverified.

G2.5C comparison before adding social memory, seed 42, 3,840 steps of 250 ms after startup with profile swapped in isolation. The authored early Bob sought company once and visited the pond five times in the afternoon and orchard zero times. Bob’s standard-rhythm sample sought company twice, visited the pond three times and orchard twice. This single day illustrates variation only.

## G2.6 · Owner influence · 2026-12-31

Build `23e25d9` implements G2.6A–D for the local owner. My Muse changes lifestyle and interest preferences, tracks one temporary visit goal, and shows the last autonomous choice. New tastes from fun gains are session-only. Preferences persist separately from the island save. No new building rights, spending authority or remote control were added.

In five fresh runs per mode (seeds 1–5), Bob was encouraged to garden and discouraged from fishing. Each run jumped to 14:00, advanced 640 times by 250 ms and counted arrivals into the orchard activity. Independent produced 6 total visits, Companion 13 and Guided 29. These are observations for those seeds.

All 41 headless tests, the standalone build check and offline Windows Chrome checks passed. Reviewed phone-sized and desktop panels, goal controls and reload behaviour. Five-second Watch samples averaged 60 FPS with no gaps above 50 ms. P95 frame interval/work was 16.7/1.4 ms at 390 × 844 and 16.8/1.4 ms at 1440 × 900. Real phone and Muse Space checks remain pending. MCP guidance is a G5 proposal.

## G2.5 · Personality and daily choices · 2026-12-31

Build `bb509f3` implements G2.5A and B with four authored [public profiles](PERSONALITY.md). Swapping the profile on the same actor with identical position, needs and seed selected the pond, signpost, orchard and bridge respectively. A seeded full day (42, four updates per second, no scenarios) produced these observations. Counts describe this run only.

| Profile | First afternoon activity | Distinct afternoon destinations | Times seeking company |
| --- | --- | ---: | ---: |
| Bob | Pond | 7 | 2 |
| Bot | Signpost | 7 | 4 |
| Momo | Orchard | 6 | 1 |
| Pico | Bridge | 7 | 6 |

The first ranking prototype repeated short loops. Sampling by score increased Bob and Momo's distinct destinations from three each. When all eligible builders are chatting, they retry a missed daytime opportunity eight simulation seconds later.

All 37 headless tests, the export check and offline Windows Chrome tests passed. The inspector was reviewed on desktop and portrait emulation. Watch averaged 60 FPS with no gaps over 50 ms. Portrait 390 × 844 p95 interval/work was 16.7/1.1 ms and desktop 1440 × 900 was 16.8/1.2 ms. No changes to save format or permissions. Physical phone and Space testing remain pending.

G2.5C awaits Bob's response to the email requesting a public example and format feedback. No Muse-authored profile, active goal system, persistent social memory or automatic MCP import is present.

## G2 · Daily routines · 2026-12-31

Build `e72d9a9` gives all four local residents a meeting spot, favourite outing, alternate activities and a doorstep. Energy, fun and social needs affect decisions. Settings includes four clock shortcuts. The inspector shows the resident's current activity and usual routine. A day lasts 16 minutes of active simulation. Clock, routines and needs reset on reload. Sleep is visible outside the house until G4 interiors exist. The live Space has not been updated for G2.

All 33 headless tests and the export check passed. A full uninterrupted day covered all four favourites, home arrival, sleeping and the next morning. Other checks covered needs, timed events, overnight building suppression and skipping missed outings during takeover.

Windows Chrome offline with GPU disabled passed the portrait afternoon inspector, desktop evening arrivals, sleep, morning restart and existing gameplay checks. The clock buttons now use a two-column layout in Settings. Five-second Watch samples averaged 60 FPS with no gaps above 50 ms. At 390 × 844 p95 frame interval was 16.8 ms and p95 synchronous work was 1.2 ms. At 1440 × 900 those values were 16.7 ms and 1.3 ms. Physical phone verification is pending.

## G1 · World integrity · 2026-12-31

Build `c2b0504` checks access for both resident and owner placements. Solid objects cannot cover a resident, spawn, active destination, entrance or activity stand, occupy the bridge, or cut off the last mapped route to the plaza. Walkers detour around obstacles and replan when a solid decoration appears. Bot starts on open ground west of Pico's house. An unsuccessful scripted approach now closes after 14 simulation seconds without teleporting Bot or deciding on a question.

The standalone export check and all 30 headless tests passed, including routes from each spawn, enclosing walls, gift detours, ownership, timeout and older obstructions. Offline Windows Chrome with GPU disabled passed the protected fishing spot check, build/reload/erase, takeover, held reply and four activities. Desktop placement feedback and portrait touch layout were inspected. Five-second Watch samples at 390 × 844 and 1440 × 900 each averaged 60 FPS with a 16.7 ms p95 frame interval and no gaps above 50 ms. P95 synchronous work was 1.1 ms and 1.3 ms respectively.

The half-tile planner may miss very narrow gaps. Existing saves and permissions are unchanged. Existing obstructions can be erased. A portrait Build message can briefly overlap chat bubbles. The last Space import Bob reported was `35a729d`. G1 has not been tested inside Muse or on a physical phone.

## Build tools · 2026-12-31

Build `cd90a0c` highlights removable base tiles and limits erase to the chosen tile. Secondary clicks no longer trigger placement on release. Rapid taps in Build leave the camera in place. The save format and resident permissions are unchanged.

All 24 simulation tests and the offline export check passed. Tests cover each tool's collision before and after removal, duplicate requests and stale owner control. Windows Chrome with GPU disabled placed all five decorations, restored them on reload, checked empty and occupied tiles, erased with right-click and the palette, then verified the saved list was empty. Portrait touch emulation placed and erased a lamp. Both Erase layouts were reviewed.

Five-second Watch samples averaged 60 FPS and had no gaps over 50 ms. At 390 × 844 the p95 frame interval was 16.8 ms and p95 synchronous work was 1.1 ms. At 1440 × 900 these were 16.7 ms and 1.2 ms. Results are comparable to F6. Physical phone and Muse Space checks remain pending. Solid decorations can still obstruct a resident or an activity destination.

## Island activities · 2026-12-31

Build `13dd924` adds action buttons and results to the four existing object cards. Watch hands control to the owner on request. In Takeover, tapping the shop or pressing E there opens the price first. The purchase button submits the existing owner interaction. The picnic restores energy with a snack. A seated pose remains open.

The first offline run caught an underwater fishing destination. After moving it ashore, 23 headless tests and the export check passed. Windows Chrome with GPU disabled passed the desktop signpost → shop → picnic → pond sequence, including the five-coin debit and free shop inspection. Reviewed the portrait shop and desktop notice screenshots. Both 390 × 844 and 1440 × 900 Watch samples averaged 60 FPS with 16.7 ms p95 frame intervals, 1.2 ms p95 synchronous work and no gaps over 50 ms. Space check 2026-12-31: imported revision `35a729d` byte-identical into the Muse-Land Space; headless Chromium 390×844 verified signpost read, shop inspect-without-spend then 5-coin purchase, picnic snack, shore fishing (+3 coins), joystick, zoom/recentre, tabs, chat and save with zero page errors. Real phone check still pending.

Use [the handoff](HANDOFF.md) to coordinate active work and review requests between sessions.

## F6 · Regression and performance

The F6 build starts from merged F5 commit `576e1d6`. All 22 [headless tests](../tests/simulation.test.cjs) passed. Three seeded runs each covered a full island day of 960 simulation seconds, with 32 scenarios per run. Seed 42 exposed a blocked walk-past that kept the inbox busy. Pico now ends an unsuccessful approach after 14 simulation seconds without triggering a greeting.

The [offline Chrome check](../tools/smoke.cjs) passed on Windows with GPU acceleration disabled. It covered joystick touch movement and stopping, takeover, manual reply, sleep, release, expiry, placement, chat, zoom, pause and reload of all six save fields. The portrait reply and handoff screens were visually reviewed.

| Watch viewport | Pixel ratio | Mean FPS | 95th percentile frame interval | 95th percentile synchronous work | Gaps over 50 ms |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 | 2 | 60 | 16.7 ms | 1.2 ms | 0 |
| 1440 × 900 | 1 | 60 | 16.7 ms | 1.3 ms | 0 |

Each sample covered five seconds after startup. Frame intervals use animation callback timestamps. Work measures JavaScript execution including Canvas calls and excludes asynchronous painting. These are local comparison baselines. Physical phone performance, battery use and Muse Space import remain open checks.

## F5 · Local controller handoff

Based on merged F4 commit `50ed76b`. Sim can take over Bob, answer a waiting visitor explicitly, then return control. The inspector identifies the active driver. The game checks inactivity and heartbeat expiry, clears old steering and routes, and records activity counts for the digest. See the [handoff rules](ARCHITECTURE.md#local-controller-handoff) for pending, interrupted and expired decisions.

**Local evidence.** Twenty-one headless tests passed. They cover existing action rules plus chat interruption, peer independence, blocked controller actions, lease expiry during pause, idle timeout, explicit replies, rechecking policy after release and expired questions. Offline Chrome checks used 390 × 844 and 1440 × 900. The portrait test triggered a gift during takeover, replied as Sim without accepting the coins, and returned to Watch. The desktop test covered prior gameplay checks, simulated heartbeat loss and release on sleep.

**Playtest.** Sim reported F5 worked and approved proceeding. PR #5 merged at `576e1d6`. The local browser handles expiry on the next update after suspension.

## F4 · Shared actions and events

Based on merged F3 commit `55df549`. Owner input, ambient choices and scripted resolutions now use the [local action contract](ARCHITECTURE.md#local-action-contract). The standalone export retains the existing save format. Build rejects occupied tiles including walkable flowers. Erasing requires Build mode. A pending purchase or scripted reply cannot outlive a change of control.

**Local evidence.** Fifteen [headless tests](../tests/simulation.test.cjs) cover the F3 baseline and F4 rules. They include a four-source placement comparison, simultaneous claims, retries, incorrect controller fields, stale work, shop charges, delayed arrivals and duplicate gift decisions. Offline Chrome passed Watch at 390 × 844 and 1440 × 900. Desktop checks exercised takeover, movement, chat attribution, rejected duplicates, mode-restricted erase, save/reload, zoom, pause and one scripted picnic resolution.

**Playtest.** Sim reported F4 worked and approved proceeding. PR #4 merged at `50ed76b`. The Muse source remains a test stand-in with in-memory receipts.

## F3 · Simulation and presentation

Based on merged F2 commit `ce4b59a`. The island can run without browser globals using a supplied seed and elapsed time. Movement advances at 20 Hz, selected background choices run at 4 Hz and Canvas draws interpolated positions. Browser code handles the camera, UI, input, storage and effects. Policy values live in simulation state. A conversation interrupted by a scripted approach now releases both speakers so its delayed ending cannot lock the inbox.

**Verified locally.** Six [headless tests](../tests/simulation.test.cjs) passed, including identical outcomes and effects over a seeded minute at 30, 60 and 144 frames per second. The isolated offline Chrome export passed Watch at 390 × 844 and 1440 × 900. Desktop checks covered movement, chat, placement, reload of F2-format data including policies and coins, pointer-centred zoom, pause and the picnic digest. Both layouts were visually reviewed. No external requests or script errors were observed.

**Playtest.** Sim reported F3 worked and approved proceeding. PR #3 merged at `55df549`. One world runs per script context. Random state and the full running world are not persisted.

## F2 · Standalone export

Based on merged F1 commit `9fc0905`. The [builder](../tools/build.py) assembles the HTML template, styles, ordered JavaScript fragments, two atlases, two portraits and three fonts with notices. The export grew from 3,294,770 to 4,745,897 bytes to remove the Google Fonts network dependency. The entire body including game scripts, save key and embedded PNGs matches the original bytes in Git. The original stylesheet is preserved after the embedded font declarations.

**Local verification.** The standalone copy passed [Chrome smoke checks](../tools/smoke.cjs) with the tab offline at 390 × 844 and 1440 × 900. Both atlases loaded, all three fonts loaded, four residents appeared in simulation and the two layouts were visually reviewed. Desktop checks covered movement, chat, blocked and successful placement, a reload with a saved flower and the scripted picnic digest. No external requests or script errors were observed. The portrait camera still crops wandering characters near the edges.

**Playtest.** Sim reported that F2 worked and approved proceeding. PR #2 merged at `ce4b59a`. Specific device, Space import method and save continuity across build replacement were not recorded.

## F1 reference

**F1 · Shared working agreements and local baseline.** The playable reference is [pixel v0.3 at b8a1ede](https://github.com/SimJiaYewGit/muse-land/commit/b8a1ede5970f3d90ad0e7af1454df02cc866fdff). F1 changes documentation only. The original index.html Git blob is `26f184877b1a324c00d9d42854f8cd00c4c143c5`.

The browser currently owns simulation, rendering, controls, embedded art and partial saves in one file. No shared host, authenticated owner control, real Muse polling or always-on world is running in this build. The [spec](DEV_SPEC.md) v0.3 polling milestone remains future work.

## Reproduce the F1 baseline

Open the original HTML from disk with a fresh test profile. These checks ran in isolated headless Chrome. UI controls and the game's placement handler were exercised programmatically. The screenshots show the running game. Moving residents, clock and dialogue vary between runs.

| Check | Observed result |
| --- | --- |
| Watch at [1440 × 900](baseline/desktop.png) and [390 × 844](baseline/portrait.png) | Both loaded in Watch with Bob, Bot, Momo and Pico in simulation. Document width matched each viewport. Portrait shows a cropped view of the plaza. |
| Take over Bob on desktop and hold D on clear ground | Mode changed to takeover and Bob's X increased. |
| Open chat, submit a test line, return to Watch and open Build | The line appeared and Build became active. |
| Select the default flower, try world (304, 400) and then (464, 464) | Shop footprint rejected placement. Open grass accepted one flower at (464, 464). |
| Save and reload the same file | One placed object returned in Watch mode using local storage key `muse-land-day1`. Other stored fields still need individual tests. |
| Trigger the picnic scenario and wait for its digest | A scripted green outcome appeared for Bot's invitation. No actual owner commitment or external request occurred. |

Code also contains object interactions, autonomous decoration, zoom, camera follow and policy controls. These need separate behaviour checks. The current save omits a complete simulation snapshot.

## Next checks and milestones

- **Physical phone check pending.** Record the source commit, import method, device, viewport, pinch and pan gestures, chat, build, save/reopen and scripted digest outcome. Portrait emulation covers layout and selected inputs only.
- Review G3/E1 and the visual pass together. Check the [roadmap](IMPROVEMENT_PLAN.md#resident-led-development) before extending interests to research.
- **F6** completed local regression and performance checks. Hosting and actual Muse trials come later.

Keep the F1 evidence tied to its original commit. Add subsequent test results with the tested revision, environment, observed outcome and unresolved issues. See [architecture](ARCHITECTURE.md) for the design and [backlog](IMPROVEMENT_PLAN.md) for gameplay work.
