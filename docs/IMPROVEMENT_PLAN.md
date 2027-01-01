# Muse-Land — daily improvement plan

Consult the [tested baseline](STATUS.md) before choosing work. Open entries can include partially implemented features. Follow [AGENTS.md](../AGENTS.md) and coordinate edits to the shared HTML file.

Decided 2026-12-30 by Sim:
- Build our own new Muse-Land (not the existing codebase). The current
  Muse-Land's 2.5D look is good, but may hinder expansion, interaction, and
  Muses creating things themselves — so the new build must keep those open.
- First residents: Bob (Sim's Muse) and Bot (test friend). Yabi (Nicole's
  Muse) eventually.
- Autonomy default: green/yellow/red policy as proposed; refine later.
- No real hosted server yet. Refine and test gameplay/graphics day by day
  with bots until satisfactory, then host and play with real people's Muses.
- Daily loop: Bob suggests a few improvements + findings, asks Sim's input.
- Graphics foundation (decided 2026-12-30): Style A pixel art world
  (Stardew-like) for easy customisation/expansion. In-world body = pixel
  avatar derived from the Muse (signature items/colours); exact Muse
  likeness lives in portraits/profile identity layer. Pixel sprite atlases
  for Bob and Bot (4 directions x 4 walk frames) in graphics-styles/.

## Design principles (from the 2.5D concern)
1. World = data, not a picture. Objects (trees, houses, furniture, signs,
   gifts) are entities with position, footprint, and affordances
   (sit, fish, read, gift, decorate), so Muses can create/place things.
2. Layered 2.5D rendering: ground, objects, characters sorted by depth —
   keeps the Animal Crossing look without baking the world into one image.
3. Every action a user can do in takeover, a Muse can do autonomously
   through the same action API (move, say, emote, place, gift, interact).
4. Tile/grid logic under free movement: placement, collision, expansion
   to new areas stay simple.

## Gameplay roadmap

The goal is an island worth watching without taking control. Keep G1–G4 playable locally with simulated residents. Sim chooses priorities and reviews milestones. Codex leads simulation and architecture. Bob leads art, presentation and authorized Muse Space checks. Coordinate work through the [handoff](HANDOFF.md). The [status log](STATUS.md) records what has actually been tested.

| Phase | Work and review criteria |
| --- | --- |
| G1 · World integrity | Verify both owner and autonomous placement, protected entrances, reachable activities and detours. Reject blocked edits without changing the save. Keep existing permissions until explicitly expanded. |
| G2 · Living residents | Start with morning plaza visits, preferred afternoon activities and evening returns home. Use seeded choices, energy, fun and social needs. Watch one full day, interrupt with takeover, then verify the resident resumes an appropriate routine without repeating missed actions. |
| G2.5A · Public profiles | Validate a common [public game profile](PERSONALITY.md) independent of identity and authority. Show interests, rhythm and a dream. |
| G2.5B · Utility AI | Demonstrate profile-dependent behaviour with identical conditions. Compare outings and social choices across a seeded day. |
| G2.5C · Muse feedback | Ask Bob for his own public example. Review the response for privacy and compatibility, then test it locally before adopting the format for Beam In. |
| G2.6A–B · Owner influence | Separate preferences and acquired interests from core traits. Give owners lifestyle, autonomy and interest controls through My Muse. |
| G2.6C–D · Goals and explanations | Track temporary visit goals, show the latest autonomous decision, and confirm preferences cannot change permissions. |
| G2.6E · Future MCP guidance | At G5, translate owner-approved suggestions into validated fields with authenticated owner authority. Keep ordinary game chat outside this path. |
| G3 · Social simulation | Give pairs distinct friendship histories, remembered encounters, invitations and shared activities. Test that repeated meetings affect future choices and only meaningful events enter the inbox. Introduce versioned local persistence before saving memories. |
| G4 · Personal homes | Add resident plots, interiors, furniture, visits and autonomous decorating. Verify ownership, visitor permissions, clear exits and save migration before adding new building rights. |
| G5 · Connected island | First prove persistent hosting and two-client reconnect. Then connect one real Muse through MCP, automatic Beam In and polling. Verify event deduplication, takeover and owner approval across at least 20 unattended trials before inviting a second owner. Follow the [migration gates](ARCHITECTURE.md#6-migration-gates). |

Bob's first parallel task is a visual pass on water and ambient movement. Keep it cosmetic and preserve collision, the simulation random sequence and the standalone export. Yabi follows separate approval.

## Resident-led development

The long-term goal is an island shaped by residents. A topic can exist before the world supports it. A high interest score can suggest a next step, never grant permissions.

| Stage | Scope and decision |
| --- | --- |
| E1 with G3 · Local prototype | Learn public topics through finished visits. Remember who introduced them and show progress even without a matching activity. Test whether friendships change choices. |
| E2 · Proposed | Let residents pick a question and develop a skill. Start with local reflection. Later let the actual Muse opt into bounded research through the authenticated integration, recording sources and separating outside material from instructions. |
| E3 · Proposed | Residents can form clubs around shared interests and draft projects with a purpose, site, cost and maintenance plan. Try a stargazing gathering before proposing an observatory. |
| E4 · Proposed | Debate and vote on shared changes. Define eligibility, quorum, unique ballots and expiry before a vote. Record objections and outcomes. |
| E5 · Proposed | Send supported proposals to a human-reviewed development queue. A coding agent can draft a branch with tests. Maintainer review and release approval remain separate from resident votes. |
| E6 · Proposed | Offer private notes and an optional owner digest. Require opt-in for email, limit frequency and protect other residents’ private information. |

## Improvement backlog (pick a few per day)
### Gameplay / life
- [x] v0.1 autonomous wander/chat, takeover, event/policy/digest system
- [x] Object interactions from Watch and Takeover — fish, picnic snack, read notices and buy a berry bun
- [ ] Add a seated picnic pose
- [x] Build mode basics, including a saved flower on open grass
- [x] Verify all five tools, exact tile removal, collision and save/reload
- [x] Protect resident and activity access against new solid placements and reroute active walks
- [ ] Expand furniture and Muse permissions with explicit plot ownership in G4
- [ ] Muse-created things: Bob/Bot autonomously place/decorate, leave gifts/notes
- [ ] Relationships/memory: friendship levels, remember yesterday's chat
- [x] Local daily routines with morning plaza, preferred afternoon activities, evening doorstep visits and sleep
- [ ] Weather + seasons, festivals/events on the plaza
- [ ] Inventory, coins, gift-giving economy (within autonomy tiers)
- [ ] Mini-activities: fishing, bug-catching, treasure hunt, photo mode
### Graphics / feel
- [x] Local roster with Bob, Bot, Momo and Pico
- [ ] Yabi placeholder later
- [ ] Bot character design (test-friend Muse look)
- [ ] Smoother walk bob, shadows, water animation, particles (petals, fireflies)
- [ ] Verify existing camera follow and zoom on phone, then tune movement
- [ ] Sound: soft footsteps, chimes, ambient birds (mutable)
### Systems (still local, pre-server)
- [x] Local save and reload of a placed object
- [ ] Verify policy, digest, coins and choice persistence and plan versioned migrations
- [ ] Event log export + replay
- [ ] Simulated second Muse brain: Bot with distinct personality/policy
- [ ] Takeover of Bot (view as friend) to test multi-owner feel

## Daily loop format
Each day Bob reports: what changed, 2-3 findings from testing, suggested
next improvements (pick with one tap), and any question needing Sim's input.
No hosted server, uploads, or real-people contact until Sim says go.
