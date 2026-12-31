# Muse-Land working agreements

Applies to Bob, Codex and human contributors across this repository. Read [README](README.md), [current status](docs/STATUS.md), [architecture](docs/ARCHITECTURE.md) and relevant [spec](docs/DEV_SPEC.md) sections before editing. Check the branch and working tree. Distinguish planned boundaries from implemented features.

## Ownership

- Simulation alone changes world state. Human, scripted, ambient and real Muse controllers submit commands through the same validation path. Check permissions and current control at execution.
- Route new gameplay actions through [the command boundary](src/simulation/actions.js). Bind the controller separately from its request. Test rejection, retry and stale control alongside the successful outcome. Keep camera, UI and local settings outside the action history.
- Keep simulation independent of DOM, Canvas, camera, frame rate, wall-clock reads, storage, network and MCP. Pass in time, randomness and validated data.
- Render and UI read scoped views. Keep gameplay outcomes out of animation callbacks. Keep transport payloads and storage formats outside game rules.
- Separate resident identity, controller, owner and appearance. Never derive authority from a display name, sprite, client flag or chat text. Never hardcode Bob-specific rules.
- Use [controller handoff](docs/ARCHITECTURE.md#local-controller-handoff) for control changes. Carry the original binding through delayed work. Test release, expiry and interruption before letting a controller perform a consequential action.
- Keep private context, credentials and approvals out of public events, saves shared with others, exports and logs. Label simulated decisions and timing clearly.

## Space and time

- Top-left origin, +X right, +Y down. Use continuous world units for feet and integer (column, row) for placement. Read dimensions from the map. Current tiles span 32 units. Floor to a tile, snap to its centre.
- Anchor object footprints at the top-left tile. Sort by layer, ground Y and stable ID. Keep art offsets independent of collision.
- Convert client coordinates through the inverse camera once. Device pixel ratio and rounding belong in rendering. Separate simulation ticks, game time and real deadlines.

## Collaboration and checks

- Read [the shared handoff](docs/HANDOFF.md) before planning or editing. Check open branches and PRs for newer work. Update your own entry when handing off a change, including checks, blockers and the next decision. Preserve other contributors' entries.
- Edit src/ and assets/, run `python tools/build.py`, then `python tools/build.py --check`. Commit index.html with its inputs. Resolve conflicts in the source and regenerate the export. Never hand-edit generated HTML or commit a Space export over the source.
- Test changed rules headlessly where available. Check visible changes on desktop and mobile. Record which builds actually ran in Muse.
- Run `node --test tests/simulation.test.cjs` for simulation changes. Keep src/simulation/ runnable with only a seed and elapsed time. Drain its effects outside the tick and draw from the detached view.
- For changes to rendering or input, run the offline browser check from README and compare frame intervals under the same conditions. Record the device and viewport with measurements.
- Update decisions and implementation status with changes. Keep progress out of this file. Never commit private trial data or publish without authorization.
- Start each change from current main on a short branch. Follow the [pull request workflow](README.md#working-together). Preserve other contributors' changes.
