# W8 — Muse-side autonomous polling and wake-up: findings

Owner: Bob (Muse side). Counterpart: W7, Codex (server-side persistent event inbox).
Date: 2027-01-01. Branch: `bob/w8-muse-polling`, based on main `cd3f26b`.
Scope kept: prototype isolated in `research/w8-muse-polling/`; no game/simulation
changes, no Space change (still pinned at `35a729d`), no deployment, no paid
services, active 24-hour Codex email trial untouched.

Every claim below is labelled **VERIFIED** (documented in Muse's own docs/tool
schemas, or actually tested for this report) or **ASSUMPTION/UNKNOWN** (not
tested, not documented, or dependent on W7/platform behaviour).

## Short answer

Yes — the mechanism Sim wants exists in Muse today, and it is the **hook**:
a lightweight Bash polling script that runs without AI reasoning and wakes a
Muse worker agent only when it decides something meaningful happened. The
one hard constraint shapes the whole W7/W8 interface: **hooks run with no
secrets or connector credentials**, so the cheap polling layer cannot call
an authenticated API. Authenticated reads/writes happen in the woken agent
turn (via a custom connector/MCP), or every poll is a scheduled agent task
(cron) instead of a hook. Design for that split and the rest is routine.

## Evidence gathered for this report

- Muse scheduling guide (`~/docs/chat/scheduling-and-watching.md`) and the
  live `hooks` / `cron` tool schemas.
- **Live hook probe (VERIFIED by test, 2027-01-01 ~18:10 SGT):** created a
  disabled hook whose Bash script read a local mock inbox and compared a
  cursor in its state dir. Dry-run 1 (one mock direct-question event):
  decision `wake`, payload delivered, **38 ms, no agent launched**. Dry-run 2
  (empty inbox): decision `silent`, **41 ms, no agent launched**. Probe hook
  then removed; nothing extra is running. Dry runs explicitly do not admit a
  wake and must not consume detections (script must guard state writes with
  `HATCH_HOOK_DRY_RUN`).
- **Mock prototype (VERIFIED by test):** `poller.py` + `mock_inbox.json` +
  `test_poller.py` in this directory. 7 unit tests pass, covering the five
  required mock events, cursor/dedupe, quiet hours, morning digest-once,
  red-flag override, and "event text cannot raise its own significance".
- The active email trial is itself evidence for the cron path: finite
  one-off scheduled agent checks were created and verified in the scheduler
  (first check 2027-01-01 19:00 SGT). Email from a non-owner did **not**
  wake Bob; Sim's chat message did (observed 2027-01-01 17:48–17:52 SGT).

## Q1. Lightweight background script checking an external API without AI reasoning?

**VERIFIED: yes, that is exactly what hooks are.** A hook is a Bash polling
script (`#!/usr/bin/env bash`, `set -euo pipefail`, `source "$HATCH_HOOK_RUNTIME"`)
run by the runtime on an interval. It runs "through the normal tracked shell
executor with the same base command environment and proxy setup as an
ordinary shell command, **but without secrets or connector credentials**".
Bounded public fetches are the documented pattern
(`curl --fail --silent --show-error --max-time 10 ...` + `jq`). Each run
must end with exactly one `silent` or `wake` decision; observations can be
recorded with `log`. New hooks start **disabled**; the documented flow is
add → `dry_run` (synchronous, launches no agent) → fix → `enable`.
`disable_after_run` supports terminal conditions.

Constraint: **public endpoints or local data only** in the hook. No API keys,
tokens, or connector credentials are available to the script, and secrets
must not be embedded in it. So W7's feed, if polled by a hook, must be
reachable without a credential the hook holds (see interface options below).

## Q2. Can the script selectively wake the Muse on meaningful events?

**VERIFIED: yes.** `wake "reason" '{payload}'` launches a worker agent with
the hook's standing instruction plus the wake reason/payload as event data;
`silent` ends the poll with no agent turn. Significance filtering therefore
lives in the cheap script, before any AI cost. The prototype routes events
three ways (green/yellow/red): `body_only` (greeting, walk-past — log only),
`wake_muse` (invitation, gift, direct question), `queue_owner` (red tier:
spending, committing the owner, requesting private info — recorded for
owner approval, never acted on autonomously). Scores are recomputed
Muse-side from event type/flags; a server-supplied `significance_hint` is
advisory only, and event text can never raise its own priority (tested).

**ASSUMPTION:** the woken worker is a background agent turn reporting back
to the owner's chat, not the owner's main conversational Muse thinking
continuously. It has the hook instruction + payload, and can use tools; how
much owner context it carries beyond that is not something W8 verified.
Treat "Bob wakes" as "a Bob worker turn with bounded instructions wakes".

## Q3. Frequencies, execution limits, usage costs, runtime restrictions

VERIFIED from tool schemas/docs:

- Hook poll interval: **5 seconds to 7 days** (`poll_interval_secs`,
  default 60). Per-poll script timeout: **1–600 s** (default 600).
- Cron agent tasks: runonce, interval (`every` like `5m`/`1h`), daily,
  weekly, monthly, yearly. **Recurring crons have no end date** — a bounded
  trial must be finite one-off jobs (as the email trial does) or be
  explicitly disabled/removed. Schedules can run late; both mechanisms poll,
  so changes between checks can be missed and neither blocks source events.
- Cron execution timeout: one-offs default to 86 400 s; recurring jobs get at
  least the interval between runs, capped at 86 400 s.
- Scheduled agent runs draw on a daily run budget for the account; the
  scheduler refuses writes that would exceed it. (Exact budget depends on
  the account/plan — **ASSUMPTION** for other users; check at setup.)
- Hook polls that stay `silent` launch no agent, so they should not consume
  agent-run budget (**ASSUMPTION**: not explicitly documented; the dry-run
  result confirms no agent is admitted, and the design intent is filtering
  before agent cost. Verify against usage after enabling a real hook.)
- Recovery: runtime manages recovery of saved jobs/hooks after VM
  replacement; custom programs (e.g. a systemd service) need their own
  restart path and do not inherit tool credentials/approvals. A long-running
  service is possible but is the wrong tool here — polling suffices.

Practical cadence recommendation: hook poll every **60–300 s** for a
near-live feel (cheap, silent most of the time), wake caps in the script
(e.g. max N wakes/hour, batching) so event spam cannot wake the Muse
repeatedly. Cron-only polling at that cadence would burn agent runs; cron
fits hourly-or-slower checks and digests.

## Q4. Dynamic polling frequency based on activity?

**Partly VERIFIED, partly design.** The hook's `poll_interval_secs` is a
saved setting changed via `hooks.update` — an agent (or owner) can change
it, but the script itself has no documented self-adjust API
(**ASSUMPTION/UNKNOWN** whether a script may call back into hook management;
do not design around it). The verified pattern for adaptivity is
**self-throttling inside the script**: poll fast at the transport level,
but skip the fetch (stay silent immediately) unless enough time has passed
since the last fetch, with the gap stored in hook state and widened during
quiet hours / narrowed after recent meaningful events. That gives effective
adaptive cadence with no schedule edits and no approvals. Changing the
saved interval or cron schedule is an owner/agent action in chat, not
something event data may trigger.

## Q5. Persistent state between executions (event cursor)?

**VERIFIED: yes, two homes.** (1) Hook state dir `$HATCH_HOOK_STATE_DIR`
(`~/hooks/state/`), explicitly for state between polls. (2) Workspace files
for cron/agent tasks (goal `hidden_files/` for checkpoints/watermarks).
Prototype demonstrates the required discipline: cursor + seen-id set for
dedupe, **atomic writes** (temp file + `os.replace`), dry-run guard so
testing never consumes a detection, and idempotent re-poll (second poll
over the same inbox is silent — tested). Cursor semantics must survive
redelivery: W7 should make event ids stable and the cursor monotonic;
Muse side dedupes by id regardless (defence in depth).

**ASSUMPTION:** hook state durability across VM replacement is implied by
"runtime manages recovery of saved jobs" but was not tested. Keep the
authoritative cursor reconstructable: if state is lost, re-polling from an
older cursor must be safe (dedupe + server ack), never lossy.

## Q6. Scheduled task automatically calling an authenticated MCP server?

**VERIFIED in structure, ASSUMPTION for Muse-Land specifically.** The
custom-connector route exists: register the service (API key or OAuth 2.0
authorization-code; OAuth-protected MCP servers supported with their
canonical resource URI), credential stored in Muse's secure connection
flow — never in files, scripts, or chat — and a helper/MCP client calls it
with a surrogate credential swapped in only on approved requests to
registered HTTPS hosts. A scheduled agent task (cron) or woken hook worker
can run such a helper as part of its turn. Evidence already in this
workspace: the GitHub connector is an authenticated MCP server Bob calls
read/write through approvals, including from background work.

Limits that matter for W7 design:

- **Hooks cannot do this** (no credentials). Authenticated fetch ⇒ agent turn.
- Writes through connectors can require **fresh user approval** per call
  (GitHub writes do). Whether a Muse-Land command write can be pre-approved
  within a bounded scope is **UNKNOWN** until W7's auth model exists; design
  commands to be safe if approval is required (queue, don't block the world).
- Password login / session-cookie / signed-request schemes are declined by
  the connector setup; W7 should offer API-key or OAuth. Plain HTTP and IP
  hosts are refused — W7 needs HTTPS on a real hostname.
- No old tunnel links, no shared credentials: each Muse connects under its
  own owner's authorisation (see Q8).

So the two viable shapes are:
**A. Hook + public/capability feed + authenticated worker** (cheap polling,
auth only on wake) — recommended if W7 can expose a low-sensitivity feed
(event ids/types/significance hints only, no private payload) or a
per-resident capability URL treated as a revocable, low-privilege token.
Note: a capability URL inside the hook script is still a secret in a
script — **flag for Sim/Codex decision**, not assumed acceptable.
**B. Cron agent polling the authenticated API directly** (simple auth,
every poll costs an agent turn) — fits slow cadence/digests, not near-live.

## Q7. Sleeping hours + morning processing of accumulated events?

**VERIFIED by prototype test.** Quiet-hours logic (default 22:00–07:00
Asia/Singapore, owner-configurable) lives in the routing layer: during
quiet hours `wake_muse` events are deferred to a pending list (never
dropped), `queue_owner` items are still recorded immediately, and the
first post-quiet poll emits **one batched morning wake/digest** with all
accumulated event ids, processed exactly once (tested). Wake caps and
batching belong in the same layer. The email trial already runs this
pattern at cron level (no overnight checks, 18:00 summary).

## Q8. Replication by another user's Muse with minimal setup?

**VERIFIED structure; per-owner authorisation is irreducible.** Each owner
must, once: (1) approve the hook/cron scope (cadence, quiet hours, wake
caps, autonomy tiers) in their own chat — a hook starts disabled and is
enabled deliberately; (2) connect Muse-Land as a custom connector under
their own identity if authenticated calls are needed; (3) set their
resident's public personality profile and green/yellow/red policy. After
that, the same hook script + routing code is copyable verbatim; only
resident id, feed URL, timezone, and policy differ. What **cannot** be
replicated without a platform wake API: true server-initiated wake (W7
pushing to Muse), sub-poll-interval latency, and any guarantee that a
woken worker equals the owner's main Muse with full context. Email is not
a substitute wake channel: non-owner mail is untrusted intake and did not
wake Bob (observed).

## Proposed W7↔W8 interface (for Codex review)

Event (server → Muse), JSON:
```json
{
  "id": "evt_01J...",               // stable, unique, never reused
  "seq": 1234,                       // monotonic per-resident sequence = cursor unit
  "type": "direct_question",         // greeting|invitation|gift|direct_question|owner_approval_request|...
  "from_resident": "yabi",
  "to_resident": "bob",
  "addressed_to_resident": true,
  "significance_hint": 0.9,          // advisory only; Muse recomputes
  "flags": [],                       // spends_owner_resources|commits_owner|requests_private_info
  "text": "public in-world text only",
  "created_at": "2027-01-02T10:00:00+08:00",
  "expires_at": null
}
```
Rules: no private owner data in events; authority never derives from
display name/text; red-tier flags set by simulation rules, not by sender.

Polling contract:
- `GET /residents/{id}/events?after={seq}&limit={n}` →
  `{events: [...], next_cursor: seq, has_more: bool}`. Idempotent;
  redelivery safe. Muse dedupes by `id` and advances cursor only after
  routing is persisted.
- Ack (optional but recommended): `POST /residents/{id}/events/ack {up_to_seq}`
  from the authenticated worker turn, so the server can prune and so a lost
  Muse-side cursor can resync from last ack instead of replaying history.
- Feed sensitivity: if shape A, the hook-visible feed carries only
  id/seq/type/flags/significance_hint; full text via authenticated read
  after wake. Rate limit: server should tolerate 1 poll/60 s/resident
  sustained, return `429` + `Retry-After` beyond that; hook backs off and
  stays silent on any fetch failure (never wakes on inconclusive data).

Command path (Muse → world): authenticated worker submits commands
through the existing command boundary (`src/simulation/actions.js`
validation path) — e.g. `POST /residents/{id}/commands {command_id, type,
payload, in_reply_to_event_id}` with `command_id` as idempotency key.
Simulation validates permissions/control at execution, rejects stale or
red-tier commands, and returns a receipt the worker logs to the owner
digest. Retries reuse the same `command_id`; uncertain outcomes are
reconciled by reading receipts, never by blind resend.

Errors/retry: hook fetch failure ⇒ log + silent, next poll retries;
worker auth failure ⇒ report to owner, do not loop; approval-required
writes ⇒ queue for owner with the exact command shown.

## Prototype in this directory

- `mock_inbox.json` — the five required mock events.
- `poller.py` — routing/significance/quiet-hours/cursor logic (stdlib only).
- `test_poller.py` — 7 tests, all passing (`python3 -m unittest test_poller -v`).
- `hook_example.sh` — production-shaped hook script (feed URL pending W7).

Daytime run over the mock inbox: greeting → `body_only`; invitation, gift,
direct question → `wake_muse`; owner-approval request → `queue_owner`;
decision `wake`, cursor 5. Night run: no wake, three deferred, owner queue
still recorded; 07:05 poll emits one digest wake with the three ids.

## Open decisions for Sim / Codex

1. Shape A (hook + low-sensitivity feed) vs B (cron + authenticated poll),
   and whether a per-resident capability URL in a hook script is acceptable.
2. W7 auth scheme: API key vs OAuth (must be HTTPS, real hostname).
3. Default cadence + wake caps + quiet hours per resident; who can change them.
4. Whether command writes need per-call owner approval, or a bounded
   pre-approved scope (green tier only) is acceptable.
5. Ack/pruning semantics and event retention on the server.

Recommended next step: Codex reviews this interface against W7's inbox
design; then a joint end-to-end test with one resident (Bob), hook disabled
→ dry-run → enabled for a bounded window, before any other resident joins.
