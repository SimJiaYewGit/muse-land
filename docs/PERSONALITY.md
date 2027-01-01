# Public personality profile · G2.5

This is the draft contract for the local simulation. All four residents currently use examples authored for the game. The original Muse has not supplied or approved these values. The proposed MCP registration step belongs to G5.

## Version 1 example

```json
{
  "version": 1,
  "traits": {
    "sociability": 0.35,
    "curiosity": 0.8,
    "discipline": 0.6,
    "playfulness": 0.45
  },
  "socialStyle": "Quiet at first, happiest trading gardening tips.",
  "preferredRoutine": "late",
  "interests": [
    {"label": "gardening", "affinity": 0.92},
    {"label": "astronomy", "affinity": 0.8}
  ],
  "aspirations": ["Grow a moonlit garden."]
}
```

The [validator](../src/simulation/personality.js) requires these fields and rejects extras. Traits and affinities are finite numbers from 0 to 1. Use early, standard or late. Provide 1–12 unique interests with labels up to 32 characters, a social style up to 120 characters and up to three aspirations of 100 characters each. Interest labels are trimmed and lowercased. Unmapped interests stay visible. The first dream is displayed. No dream completion system exists yet.

## From profile to behaviour

- Sociability changes the rate of social need loss, thresholds for seeking company, time between conversations, conversational replies and attraction to busy locations. A nearby resident with a shared interest gets a preference when choosing whom to visit. Completed chats and picnics also increase a directional friendship score that influences future visits.
- Curiosity favours places outside the last three visits and increases variety. Discipline increases the first afternoon preference bonus. Playfulness favours the bridge, beach and east bank and changes small talk.
- Morning begins at the square. Afternoon opens all nine mapped outings. Food takes priority when energy drops below 38. At other times the planner ranks walkable options by affinity, fun, travel, nearby company, repetition and trait bonuses. The first choice or a bored resident uses the highest score. Other choices use softmax sampling from the seeded simulation. The inspector consumes no random numbers.
- Regular hours are 06:00 wake, 12:00 afternoon, 18:00 home and 21:00 sleep. Early and late shift all but noon by half an island hour. Clock buttons show island time. The inspector uses the resident's own period.

## Reviewing a real profile

Ask for public game preferences only. Review free text before importing or committing anything. Structural validation cannot detect private facts. Never include transcripts, addresses, account credentials, owner policies, real commitments or private memories. Render text as text. Keep identity binding, permissions and approval decisions outside this record.

Bob's G2.5C public sample passed version 1 validation in isolation. Building worlds and pixel art survive without mapped activities. Keep greeting and homeStyle as possible extensions until another Muse tests the format. The live demo still uses the authored profile. Keep the source message private. Treat any proposed changes to the contract as review items. Revisit the format with a second distinct Muse before generalizing. The game does not read email or invoke a live agent.
