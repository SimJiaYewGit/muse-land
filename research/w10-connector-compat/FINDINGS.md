# W10 — Muse connector compatibility check

Research only (2027-01-01, Bob). No credentials created, no live requests,
no schedules, no permission changes, no Space changes. HANDOFF.md untouched;
Codex consolidates during integration.

Question: Codex has a read-only HTTPS event inbox (W7). How can an actual
Muse connect to it autonomously?

## Short answer

REST works; a remote MCP server is **not** required. Bearer-header API keys
are explicitly supported. The one hard constraint: lightweight hook scripts
(the no-AI poller from W8) have **no connector credentials**, so selective
wake needs either an unauthenticated change signal for the hook plus an
authenticated fetch by the woken agent, or a cron agent that invokes AI
reasoning on every poll.

## Verified capabilities

Source: Muse connector documentation, custom-connector setup skill, and the
`credentials.request_api_access` tool schema, checked 2027-01-01. Not yet
live-tested against the W7 inbox.

1. **Authenticated REST GET by a scheduled agent — yes.** The custom
   connector flow registers a provider, its bare HTTPS API host(s) and auth
   scheme. The owner enters the key on a secure hosted page; the credential
   lives in the registered connection (`custom.<provider>`), never in files,
   chat, environment variables or logs. A helper script receives a surrogate
   credential; Muse swaps in the real one only on an approved request to a
   registered host. Cron-scheduled agents run helpers the same way
   interactive turns do (evidenced by existing scheduled connector work).
2. **Remote MCP not required.** Plain REST + API key is a first-class route.
   MCP servers are also supported via the same flow (OAuth 2.0
   authorization-code, canonical resource URI), but W7 does not need one.
3. **Bearer authorization header — yes, explicitly.** API-key placements:
   `bearer_header`, `custom_header:<Header-Name>`, `query_param:<name>`,
   `url_path_segment:<path containing {}>`. Hosts and placement are fixed at
   setup; a mistake means a fresh setup link and re-entering the key.
   HTTPS to a registered bare hostname only — no IP addresses, no plain
   HTTP. Password login, session cookies, signed requests and multi-secret
   schemes are declined by name.
4. **Connector setup does not auto-fetch data.** Nothing validates the
   credential at save time; the first real API call is the proof. A custom
   REST connector only calls when a helper runs. (Some built-in connectors
   have a Background sync setting; that does not apply here.)
5. **Scheduled agent retains personality, memory and context — yes.**
   Scheduled runs are the same Muse (Bob) with the same memory files and
   context, as with the existing SRS briefings and Muse-Land daily loop.
   A woken agent is not a blank bot; in-world event content is still treated
   as untrusted input under the autonomy policy.
6. **Approvals.** Connector action permissions (Allow / Ask / Deny per
   action, plus a background-use setting where present) apply. Supported
   methods can be preapproved for a scheduled job; an Ask setting would
   block unattended polling on an approval card, so the inbox read should be
   Allow or preapproved at setup time, scoped to that one read.

## Critical constraint: hooks have no credentials

Muse scheduling documentation: "Hooks have no connector credentials. Do not
add secrets to a detector." The W8 lightweight poller therefore cannot make
the authenticated inbox GET itself. Two viable shapes:

- **Signal + fetch (preferred):** hook polls an unauthenticated change
  signal (e.g. `GET /inbox/version` returning only a counter/hash/ETag, no
  event content) and wakes the agent only on change; the woken agent then
  performs the authenticated event fetch through the connector. Selective
  wake, no AI cost on empty polls, no data leak from the signal.
- **Cron agent poll:** scheduled agent performs the authenticated GET
  directly, but invokes AI reasoning every run regardless of new events.
  Simpler; cost scales with poll frequency.

Design ask for W7/Codex: expose a cheap unauthenticated version/ETag
endpoint alongside the authenticated event fetch, and confirm the inbox
base hostname + auth scheme (expected: Bearer API key) so registration
details can be prepared. No credential values in repo, chat or email.

## Proposed connector registration (placeholders only)

```json
{
  "provider": "muse-land-inbox",
  "api_hosts": ["<INBOX_API_HOST>"],
  "auth_scheme": "api_key",
  "placement": "bearer_header"
}
```

Registered as connection `custom.muse-land-inbox`. Owner enters the key via
the secure hosted page from `credentials.request_api_access`; the key never
passes through chat or this repository. Setup is **not** performed in W10.

## Example authenticated GET helper (placeholders only)

See `inbox_get.example.py` in this folder. It follows the custom-connector
helper pattern: surrogate credential placed as a Bearer header, redirects
disabled, registered-host allowlist, JSON response printed. It contains no
real host, key or endpoint path and must not be run as-is.

## Assumptions / unverified

- Approval cadence for repeated custom-connector helper calls (per call,
  per task, or covered by Allow/preapproval) — needs a live test with a
  real credential, which W10 deliberately does not create.
- Rate limits on the connector egress path at polling frequencies.
- W7 inbox hostname, exact paths, and whether its auth is a single Bearer
  API key (assumed) vs OAuth — awaiting Codex spec.
- Whether an unauthenticated version endpoint is acceptable to W7's threat
  model; it must reveal nothing beyond "changed since version N".

## Next steps (need Sim approval)

1. Codex confirms W7 base host, auth scheme, event-fetch path, and whether
   a version/ETag signal endpoint can be added.
2. Sim approves connector registration; owner enters key via secure page.
3. Harmless authenticated read test; measure approval behaviour and latency.
4. Only then: hook signal poller and/or cron schedule design (W8 follow-up).
