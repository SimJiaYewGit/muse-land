#!/usr/bin/env bash
# W8 example: Muse hook polling script (the cheap, no-AI layer).
# Verified protocol (dry-run tested 2027-01-01): a hook script is Bash,
# sources $HATCH_HOOK_RUNTIME, keeps state in $HATCH_HOOK_STATE_DIR, has
# NO secrets or connector credentials, and must end with exactly one
# silent "..." or wake "..." call. Only wake launches a Muse worker agent.
#
# Production shape: fetch W7's PUBLIC or capability-URL event feed with a
# bounded curl, run the significance routing from poller.py, then wake only
# if an event crosses the threshold. Authenticated fetching cannot happen
# here (no credentials in hooks) — see FINDINGS.md Q6 for the two options:
# (a) W7 exposes a low-sensitivity signed/capability feed for the hook, and
#     the woken worker does the authenticated read via a custom connector;
# (b) skip the hook and let a scheduled cron agent poll authenticated —
#     simpler auth, but every poll costs an agent turn.
set -euo pipefail
source "$HATCH_HOOK_RUNTIME"

# Placeholder feed URL: W7 to provide. Bounded fetch, fail silent.
feed_url="${MUSE_LAND_EVENT_FEED_URL:-}"
if [ -z "$feed_url" ]; then
  silent "event feed not configured yet (W7 pending)" '{}'
  exit 0
fi

state_file="$HATCH_HOOK_STATE_DIR/cursor.txt"
cursor="0"
[ -f "$state_file" ] && cursor="$(cat "$state_file")"

if ! body="$(curl --fail --silent --show-error --max-time 10 "$feed_url?after=$cursor")"; then
  log "feed_fetch_failed" '{}'
  silent "feed fetch inconclusive" '{}'
  exit 0
fi

# Routing summary computed by the same rules as poller.py (jq stand-in here:
# count events at/above the wake threshold outside quiet hours).
wake_count="$(printf '%s' "$body" | jq '[.events[] | select(.significance_hint >= 0.5)] | length')"
new_cursor="$(printf '%s' "$body" | jq -r '.next_cursor // empty')"
log "poll" "{\"cursor\":\"$cursor\",\"wake_count\":$wake_count,\"dry_run\":\"$HATCH_HOOK_DRY_RUN\"}"

# Dry runs must not consume detections: only persist state on live runs.
if [ "$HATCH_HOOK_DRY_RUN" != "1" ] && [ -n "$new_cursor" ]; then
  printf '%s' "$new_cursor" > "$state_file.tmp" && mv "$state_file.tmp" "$state_file"
fi

if [ "$wake_count" -gt 0 ]; then
  wake "meaningful Muse-Land events" "{\"wake_count\":$wake_count,\"cursor\":\"$new_cursor\"}"
else
  silent "no event crossed the wake threshold" '{}'
fi
