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

## Improvement backlog (pick a few per day)
### Gameplay / life
- [x] v0.1 autonomous wander/chat, takeover, event/policy/digest system
- [x] Object interactions from Watch and Takeover — fish, picnic snack, read notices and buy a berry bun
- [ ] Add a seated picnic pose
- [x] Build mode basics, including a saved flower on open grass
- [x] Verify all five tools, exact tile removal, collision and save/reload
- [ ] Protect resident and activity access when placing solid objects, then extend furniture and Muse permissions
- [ ] Muse-created things: Bob/Bot autonomously place/decorate, leave gifts/notes
- [ ] Relationships/memory: friendship levels, remember yesterday's chat
- [ ] Daily routines: morning plaza, afternoon activities, evening home, sleep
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
