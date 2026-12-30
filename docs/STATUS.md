# Muse-Land implementation status

## F2 · Standalone export candidate

Based on merged F1 commit `9fc0905`. The [builder](../tools/build.py) assembles the HTML template, styles, ordered JavaScript fragments, two atlases, two portraits and three fonts with notices. The export grew from 3,294,770 to 4,745,897 bytes to remove the Google Fonts network dependency. The entire body including game scripts, save key and embedded PNGs matches the original bytes in Git. The original stylesheet is preserved after the embedded font declarations.

**Local verification.** The standalone copy passed [Chrome smoke checks](../tools/smoke.cjs) with the tab offline at 390 × 844 and 1440 × 900. Both atlases loaded, all three fonts loaded, four residents appeared in simulation and the two layouts were visually reviewed. Desktop checks covered movement, chat, blocked and successful placement, a reload with a saved flower and the scripted picnic digest. No external requests or script errors were observed. The portrait camera still crops wandering characters near the edges.

**Remaining export gate.** Verify the candidate on a real phone in Muse Space, including import size, font rendering, touch behaviour and save continuity across replacing a build. Do not infer Space compatibility from Chrome. No hosting, real polling or simulation refactor was added.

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

- **Muse Space check pending.** Record the source commit, import method, device, viewport, touch controls, chat, build, save/reopen and scripted digest outcome on a real phone. Portrait emulation covers layout only. Confirm the offline asset restrictions before changing export behaviour.
- **F2** has passed local export checks. The original commit remains available for comparison during Space validation.
- **F3–F6** cover simulation and presentation separation, unified actions and events, controller switching and regression checks. Hosting and actual Muse trials come later.

Keep the F1 evidence tied to its original commit. Add subsequent test results with the tested revision, environment, observed outcome and unresolved issues. See [architecture](ARCHITECTURE.md) for the design and [backlog](IMPROVEMENT_PLAN.md) for gameplay work.
