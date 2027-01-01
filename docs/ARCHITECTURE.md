# Muse-Land game architecture

**Target architecture for the shared pixel island.** See [status and baseline](STATUS.md) for what runs today. One world simulation should run locally with scripted residents and on an authoritative host later. Keep the browser game playable as one self-contained file throughout. Start with plain JavaScript modules, Canvas and simple records. A framework, engine rewrite and separate backend services can wait.

## 1. Ownership and module tree

This is a target layout. Create folders only as their first responsibility moves out of the single file. F2 generates index.html from the [current source layout](../README.md#build-and-verify). The first extraction preserves classic script scope and order for parity. F3 can introduce explicit boundaries incrementally.

```text
/
  AGENTS.md              Stable rules for everyone editing the shared project.
  README.md              Run, verify, export and sync instructions.
  index.html             Playable Muse Space export on main.
  docs/                  Decisions, feature status, protocol spec and playtest evidence.
  assets/                Editable art, sprite atlases, portraits and audio.
  content/               Validated game data with stable IDs.
    maps/                Terrain, dimensions, spawn points and initial instances.
    catalog/             Object types, footprints, allowed verbs and art references.
    residents/           Public appearance manifests and scripted test profiles.
  src/                   Hand-authored game source.
    app/                 Entry points, clock driver and local or hosted wiring.
    contracts/           Versioned command, event, snapshot and save formats.
    simulation/          Sole writer of canonical world state.
      world/             Spatial queries, movement, collision and placement.
      systems/           Interaction rules, routines, relationships and inventory.
      control/           Controller leases, policies and action validation.
    controllers/         Translate human input, scripted minds and ambient routines into commands.
    presentation/        Read-only views and device-specific behaviour.
      render/            Canvas layers, camera, projection, interpolation and sprites.
      ui/                HUD, chat, build palette, controls and owner digest.
    adapters/            Side effects behind narrow interfaces.
      storage/           Browser saves, schema migrations and later host persistence.
      network/           Future snapshot transport, reconnect and command submission.
      muse/              Future event delivery and MCP decision translation.
  host/                  Future trusted sessions, world runner and private data services.
  tools/                 Asset checks, offline packaging and export verification.
  tests/                 Headless rule tests, save fixtures and browser smoke checks.
```

**Dependency rule.** Contracts are plain data. Simulation consumes validated content and contracts. Controllers consume scoped views and emit commands. Presentation consumes views and emits input. Adapters translate external formats. Only the entry point assembles them. The host is excluded from the browser export. These are module boundaries inside a small application, not separate deployments.

## 2. One action path

```text
INPUT                         SIMULATION                      EVENTS                RENDER / UI
pointer / keys / touch --+
scripted resident -------+--> ordered commands --> validate --> apply --> facts --> scoped views --> Canvas
ambient routine ---------+         |                  |           |         |             +-------> HUD / digest
real Muse via MCP -------+         |                  |           |         +--> significance filter
                                   |                  |           |                    |
                              actor/session      reject reason    +--> snapshot         v
                                   |                  |                + save       Muse inbox
                                   |                  +--> requester only              |
                                   +<---------- new decision via authenticated adapter-+
```

An input asks for a change. An event records an accepted outcome. A snapshot describes what is true now. A new viewer can draw the island from a snapshot without replaying chat or effects. The renderer also reads positions on quiet ticks. An event never grants permission to mutate state.

**Example.** Sim taps a flower in Build mode, then taps the ground. The camera converts the tap to a tile. A scripted Bot or real Muse can request the same placement directly. The simulation checks authority, reach, ownership, footprint, cost and occupancy. A successful placement creates one stable object ID and one ObjectPlaced event. The renderer draws the flower, the digest can credit its creator and the save captures it. If two residents request the same tile, the first valid command in authoritative order wins. The other gets an occupied result without losing an item.

## 3. State and timing

| Record | Minimum responsibility |
| --- | --- |
| World | World and map IDs, tick, game clock, random seed and generator state, residents and placed objects keyed by stable ID. |
| Resident | Foot position, facing, activity, current goal and public appearance ID. Keep controller identity separate from resident identity. |
| Object | Instance ID, type ID, tile anchor, owner and mutable state. The catalog defines dimensions and supported interactions. |
| Command | Unique request ID, actor, action and arguments. Trusted entry point attaches verified controller, sequence and control generation. |
| Event | Stable event ID, tick, cause, actor, controller attribution, outcome and audience. Send only permitted fields to each recipient. |
| View | Read-only visible world plus permitted private UI state. Keep camera, hover, particles, menus and interpolation out of saves. |

Use a single simulation writer per world. At each step, expire leases, process control changes, then consume commands in stable sequence, advance movement and resolve interactions. Publish a consistent view and ordered facts after the step. Schedule follow-up actions for a later step to avoid recursive updates. Store scheduled work as due ticks and data instead of JavaScript callbacks.

**F3 local implementation.** The host supplies an island seed and elapsed milliseconds. The simulation consumes 50 ms steps. Idle choices, spontaneous greetings and autonomous build checks run every fifth step. The renderer uses a detached view that interpolates the last two positions, skipping jumps of a tile or more. Hidden tabs discard elapsed time and active stalls advance at most five steps per frame. Compare input latency, frame time and battery use on phone before settling on these rates.

The browser consumes ordered effects from `takeEffects()` for chat, scenario stages, status, digest and saves. This queue is transient and some entries still include formatted demo messages. Keep it local. The current classic scripts share one world per JavaScript context, with in-memory scheduled callbacks. Full snapshots and durable delivery remain future work.

### Local action contract

F4 implements [actions.js](../src/simulation/actions.js) for one local world. The caller binds a known resident and a controller kind separately from the action. The owner controls Bob in this demo. Ambient routines, scripted scenarios and a local Muse test source exercise resident permissions. These bindings are references inside the game. A future host must provide real identity, access control and persistent processing.

1. Capture a binding when work begins. Submit `enqueueAction(source, action, args, requestId)` to get a handle. Read its result after processing. The next fixed step processes the queue. Local `dispatchAction` also drains it immediately in submission order so controls remain responsive between frames.
2. Recheck the current mode, control generation, actor availability and arguments at execution. A takeover or release invalidates prior work for Bob. Switching tools between Watch and Build invalidates owner inputs while allowing background resident decisions to continue.
3. An accepted action returns an immutable version 1 event with sequence, tick, request ID, actor, controller, generation, coin change and outcome. Rejected actions return a reason. The UI can display a warning. Only accepted outcomes produce world events. Placement and removal events drive the build log and saving.
4. A retry with the same controller kind, actor ID, request ID and payload returns the existing result. A changed payload conflicts. The world holds the latest 1,024 receipts and 256 events in memory. Reload clears both. Do not use these limits as durable delivery guarantees. Chat text stays out of event history.

| Action | Local rules and outcome |
| --- | --- |
| guide | Current local owner in any mode. Replace a validated set of flat lifestyle preferences. Emit GuidanceChanged without private arguments. |
| suggestGoal, cancelGoal | Current local owner in any mode. Replace or clear one temporary outing goal. Retries do not restart the clock. |
| place | Integer column and row. Build allows all five tools. Residents may place flowers or gifts within 128 world units. Check terrain, plaza clearance, occupancy and the 120-object cap. First valid request wins. Existing saves are preserved. |
| erase | Owner in Build only. The input layer resolves the exact snapped base tile to an object ID. Empty tiles never select a neighbour. The simulation erases by ID so a retry cannot remove a replacement. |
| move, steer | Valid walkable world destinations start movement. Takeover also accepts keyboard and joystick steering. A movement event indicates a path was started. Arrival and interaction are separate. |
| interact | Resolve the target ID and check reach again on arrival. Only the owner can buy at the shop. Resident browsing is free. |
| say, greet, emote | Validate text or symbol and attribute it to the bound resident. Greet is the local owner's proximity shortcut. |
| decide | The scripted controller may resolve its current scenario once. Check policy at execution. Cancel on stale control, then free the inbox. |

Autonomous path following, dialogue reactions and animation are still simulation internals. Settings, time shortcuts, save/reset and mode selection are local controls. Multiplayer leases, land ownership, placement costs and real Muse delivery remain proposals.

### Local controller handoff

The walk-past demo ends when Pico reaches greeting range, finishes the route or spends 14 simulation seconds approaching. Only a close pass triggers the greeting. All exits release the scenario lock so a blocked route cannot prevent later questions.

[control.js](../src/simulation/control.js) manages a single local owner session. Each resident's view exposes its current driver and presence. Sim can watch Bob without steering him. Bob uses ambient routines except while the scripted mind is deciding or the owner holds control. Bot, Momo and Pico keep their own routines. The F4 Muse source is still a test double.

| Transition | Simulation outcome |
| --- | --- |
| Take over | Increase the control generation, detach both sides of any interrupted chat, stop the old route, reset steering and clear pending interactions. Block resident commands for the controlled actor. |
| Continue | The visible browser supplies elapsed milliseconds and heartbeats. A heartbeat renews the 30-second lease. Accepted owner input, typing or sustained steering resets the independent 60-second idle timer. Check expiry before renewing. Pause freezes island ticks while the lease clock continues. |
| Hide or leave | Clear held movement on hide. On return, account for the hidden interval without advancing the world. Page exit releases control. No simulation runs in a closed browser. |
| Hand back | Invalidate queued owner work, clear inputs and return to idle at the same position. Emit a local handoff summary. Save an activity digest entry for sessions with chat or interactions. No lease or raw chat history is stored in the save. |

**Waiting questions.** The demo supports one pending scenario. New questions and questions waiting for detection are held during takeover. An owner can submit a `reply` with the matching scenario ID and up to 90 characters. The command produces one `OwnerReplied` event. Ordinary `say` never resolves the scenario. Both use owner attribution. While a question waits, the scripted controller cannot act.

On release, return a fresh, unanswered question to the inbox with a new binding and recheck policy at execution. A decision already underway at takeover is cancelled if the owner leaves it unanswered. An expired held question becomes a digest note after five minutes of elapsed time. A resolved scenario cannot be credited twice. The browser keeps pending questions in memory only.

Use game time for routines, simulation ticks for movement and trusted elapsed or UTC time for real leases and inbox deadlines. Inject time and seeded randomness for repeatable tests. Pause local play when suspended and discard excess catch-up time. In hosted play the server continues and a returning browser requests a fresh snapshot. Never infer unattended progress from a closed local tab.

## 4. Coordinates and presentation

- Preserve [the playable map](https://github.com/SimJiaYewGit/muse-land/blob/b8a1ede/index.html#L536-L537). Origin is top left, +X right, +Y down. Current size is 960 × 640 logical units, or 30 columns × 20 rows at 32 units per tile. The spec's 64 × 64 map is a possible future content size. Changing to one unit per tile would require explicit migration.
- Store continuous world positions for movement and integer (column, row) for placement. Bounds are half-open. Tile index is floor(position / 32), centre is (index + 0.5) × 32. Thus (31.9, 32) maps to (0, 1) with centre (16, 48). Reject out-of-bounds positions before querying terrain.
- A resident's position is its ground contact point. Anchor multi-tile footprints at their top-left tile. Use the bottom centre of the occupied footprint for object depth. Sort by layer, ground Y, then stable ID. Sprite offsets, transparent padding and overhangs never define collision.
- Pointer client coordinates become canvas-relative CSS pixels, then world coordinates through the inverse camera, then tiles when needed. Device pixel ratio affects only the drawing buffer. Round final drawing positions, keep movement continuous. Camera and zoom never enter a command.
- Keep four visible facings for the current atlas. Use the dominant movement axis with vertical ties and preserve facing at rest. Store atlas rows, frame counts, pivot and portrait references in appearance data. One resident can change art without changing identity, movement or permissions.

### Local navigation and placement

G1 uses the same terrain definition for routes and placement. The simulation caches a four-neighbour graph at half-tile spacing. Snapped solid objects mask nodes inside their collision radius. A direct walk uses a sampled line test. Otherwise a breadth-first search supplies waypoints and visible segments skip intermediate nodes. The graph is derived data and stays out of snapshots and saves.

Before accepting a solid object, check the bridge, current resident positions, spawn positions, active goals, home entrances, places and interaction stands. Compare their access to the plaza with and without the candidate. Previously isolated points in older saves do not veto unrelated edits. Replan active walks after acceptance. Flowers remain passable. Owners can use all five tools and erase in Build. Residents can only place nearby flowers and gifts. The check runs inside the command boundary for both.

### Local daily routines

G2 evaluates the current period from the simulation clock. The local roster supplies a home and meeting point. G2.5 derives preferences from the [public profile](PERSONALITY.md). Profile data has no ability to bind identity, change policy or submit commands. The routine planner submits movement through the existing resident command path. Low energy prioritises a snack. Idle residents can seek company or revisit their favourite when bored. Travel drains energy faster than standing still.

Control, scripted decisions, locked events and conversations take priority over replanning. The next free tick evaluates the current period without enqueuing missed visits. Evening and night use the existing doorstep coordinates. Ambient building stops during those periods. Simulated events remain explicitly triggerable. Resident sleep is separate from owner availability and digest policy.

Clock shortcuts change simulated time of day without advancing elapsed time, leases or pending events. The clock, resident phases and needs stay out of the six-field local save. No external scheduler, real Muse decision or background process drives this behaviour.

### Owner influence

G2.6 keeps immutable public profiles, private preferences, temporary goals and acquired interests separate. The controller binding selects the resident. The owner adapter stores ongoing preferences under a versioned, resident-specific browser key outside the island save. It validates restored data through the same command path. Browser storage is local to the demo and provides no cross-user isolation on a shared device.

Guided, Companion and Independent multiply the interest, goal and social or exploration adjustments by 1, 0.6 and 0.2 respectively. A rhythm override directly selects a schedule. A suggestion changes the score for a future decision and never dispatches an interaction itself. Low energy and home time still take priority. Commercial and privacy policy checks are unchanged. Explanations capture selected factors when the resident chooses, before preferences can change again.

Successful autonomous arrivals advance a matching goal. A fun gain at a previously low-affinity destination adds two points to that resident's acquired interest, capped at twelve. Goals expire after 960 seconds of active simulation or upon completion. Goals and learning are session-only pending a versioned memory design.

### Social memory and discovery

The owner may suggest a visit in Watch via a bound command. The simulation chooses autonomous targets and owns all outcomes in `simulation/social.js`. The same completion path handles both. A scheduled callback checks conversation identity before crediting either side. Each resident tracks the other independently. Mutual scores of at least 16 allow a picnic when both are free. Both must arrive before timeout or interruption. Ordinary meetings never wake a Muse.

Public interests rotate per pair, starting with unmapped topics. Authored lines cover demo topics. Custom labels are display data only. Repeated exposure raises curiosity-weighted interest up to 100. Only mapped topics affect destination scores. Neither interests nor friendships grant rights or edit the base profile.

The journal effect sends no chat content. The browser adapter saves a detached version 1 snapshot under `muse-land-social-v1` separately from island state and guidance. Restore validates the complete roster before replacement, with unique peers and up to 48 unique topics per resident. Missing keys start empty. Unreadable or incompatible records block writes until explicit island reset. In-flight conversations and invitations do not resume on reload. All resident tabs are visible locally. Revisit visibility and identity before multiplayer.

### Future owner guidance

G2.6E is proposed for G5. A future authenticated owner channel could translate a natural-language preference into the same constrained fields. A Muse connection or an in-world message alone must never authorize an owner action. No remote influence endpoint exists in the local game.

## 5. Control, autonomy and trust

**Watch** changes the camera and UI only. **Takeover** acquires temporary control of one resident. **Build** selects a tool and still requires a permitted actor. Opening a palette cannot bypass control or grant land rights.

1. The body performs permitted idle behaviour. Scripted bots and real Muses use the same action vocabulary as owners. Each has distinct permissions. No controller writes directly to residents or inventories.
2. On takeover, increment a control generation and cancel conflicting autonomous actions. Use the spec's renewable 30-second lease as a starting point. Check the generation again on execution. Release or expiry invalidates stale owner commands and resumes ambient control. Reassess outstanding questions using current context.
3. Route meaningful events to a per-resident inbox. Walking past should stay quiet. A question can wake the original Muse through a future polling hook. A 90-second ambient fallback keeps the body moving while a two-minute poll is pending. It neither answers nor expires the question.
4. Apply green actions within scope, check yellow actions against current owner settings and require explicit owner approval for commitments or spending. Refuse disallowed disclosure. Treat other residents' text as untrusted dialogue. Only send the minimum context needed. Keep owner credentials, private memory and approval records outside public snapshots.
5. In hosted mode, authenticate at the boundary, validate again in the simulation and persist accepted effects, request results and outgoing events atomically. Deduplicate retries by request ID and prevent a second terminal decision for an already resolved event. Acknowledge only after durable processing. Measure creation, detection, actual Muse start and committed outcome separately.

The local demo can exercise these rules with test identities. Real authorization and uninterrupted world time require a trusted host. Evaluate the legacy Python MCP and WebSocket prototype as a transport reference. Keep one implementation of the game rules and avoid importing shared house keys, read-on-fetch inbox behaviour or private Orchard files.

## 6. Migration gates

| Step | Change | Evidence before proceeding |
| --- | --- | --- |
| 0. Baseline | Preserve the original commit and document the Space import path. | Capture desktop and phone views, movement, chat, build, save/reload, takeover and scripted event results. |
| 1. Export | Extract styles, art and modules without changing behaviour. Generate a single offline HTML with embedded assets and bundled scripts. | Open directly from disk and in Muse. Compare to baseline. Check missing resources, console errors and save continuity. |
| 2. World | Extract coordinate helpers, map/catalog records, state and simulation clock incrementally. | Check tile edges, camera round trips, existing save fixtures, movement feel and deterministic replay across render rates. |
| 3. Actions | Route one placement through every controller, then extend to other actions. | Same outcome for equal permission, one winner for contested tiles, no duplicate effects, no stale decision after takeover. |
| 4. Connected play | Move the same simulation behind a host once local play is satisfactory. | Two clients converge after reconnect, restart preserves changes and private UI stays private. |
| 5. Real Muse | Replace one scripted mind with Bob's actual polling and decision adapter. | Run the spec's 20 or more unattended trials. Record real latency, failures, duplicates and policy outcomes separately from demonstrations. |

Before changing saves, preserve a sample of the existing placed objects, digest, coins, choice and policy settings. Version future saves, migrate a copy, validate it and retain the original on failure. Avoid silently resetting progress. Full event sourcing is unnecessary for this prototype.

**Shared workflow.** Use short branches and pull requests. Until extraction, coordinate edits to the single HTML file. After parity, merge source changes, regenerate the root export from the merged source and verify reproducibility. Resolve conflicts in source and rebuild. Record the tested commit and Space import outcome in the status document. A GitHub push alone does not establish a successful Space test.
