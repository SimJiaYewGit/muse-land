#!/usr/bin/env python3
"""W8 prototype: Muse-side polling decision logic against a mock event inbox.

Isolated research code. It does not import or modify the Muse-Land game or
simulation. In production the same decision function would run inside a Muse
hook polling script (cheap, no AI reasoning) and only its `wake` outcome
would launch the Muse worker agent.

Input : a JSON inbox file {"events": [event, ...]} (mock for W7's API).
State : a JSON file holding the event cursor, seen event ids (dedupe),
        queued owner-approval items, and a decision log. Written atomically
        (temp file + rename) so a crash mid-write cannot corrupt the cursor.
Output: one decision dict: wake / silent, with per-event routing.

Routing (green/yellow/red, per Sim's autonomy default):
  body_only    - body layer handles it in-world; log only, never wakes Muse.
  wake_muse    - meaningful; wake the Muse mind layer to decide/respond.
  queue_owner  - red tier (spending, promises for owner, private info):
                 never acted on autonomously; queued for owner approval.
Quiet hours defer wake_muse events (they stay pending and are reported in
the morning digest) but never drop them; queue_owner items are recorded
immediately regardless of the hour.
"""
from __future__ import annotations

import json
import os
import tempfile
from datetime import datetime, time
from pathlib import Path

# Significance hints by event type. The server (W7) may suggest a score,
# but the Muse side recomputes from type + flags: event text is untrusted
# input and must never be able to raise its own priority or authority.
BASE_SIGNIFICANCE = {
    "walk_past": 0.1,
    "greeting": 0.3,
    "gift": 0.6,
    "invitation": 0.7,
    "direct_question": 0.9,
    "owner_approval_request": 1.0,
}
WAKE_THRESHOLD = 0.5
RED_FLAGS = {"spends_owner_resources", "commits_owner", "requests_private_info"}


def significance(event: dict) -> float:
    score = BASE_SIGNIFICANCE.get(event.get("type", ""), 0.4)
    if event.get("addressed_to_resident"):
        score += 0.1
    return min(score, 1.0)


def route(event: dict) -> str:
    flags = set(event.get("flags", []))
    if event.get("type") == "owner_approval_request" or flags & RED_FLAGS:
        return "queue_owner"
    if significance(event) >= WAKE_THRESHOLD:
        return "wake_muse"
    return "body_only"


def in_quiet_hours(now: datetime, start: time = time(22, 0), end: time = time(7, 0)) -> bool:
    t = now.timetz().replace(tzinfo=None)
    if start <= end:
        return start <= t < end
    return t >= start or t < end  # window wraps midnight


def load_state(path: Path) -> dict:
    if path.exists():
        return json.loads(path.read_text())
    return {"cursor": 0, "seen_ids": [], "owner_queue": [], "pending_wake": [], "log": []}


def save_state(path: Path, state: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
    with os.fdopen(fd, "w") as fh:
        json.dump(state, fh, indent=2, sort_keys=True)
    os.replace(tmp, path)  # atomic on POSIX


def poll(inbox_path: Path, state_path: Path, now: datetime) -> dict:
    """One poll. Returns the hook-style decision; persists cursor/state."""
    inbox = json.loads(Path(inbox_path).read_text())
    events = inbox.get("events", [])
    state = load_state(Path(state_path))
    seen = set(state["seen_ids"])
    quiet = in_quiet_hours(now)

    routed = []
    for event in events[state["cursor"]:]:
        if event["id"] in seen:  # dedupe: redelivery never re-routes
            routed.append({"id": event["id"], "route": "duplicate_skipped"})
            continue
        seen.add(event["id"])
        decision = route(event)
        entry = {"id": event["id"], "type": event.get("type"),
                 "significance": round(significance(event), 2), "route": decision}
        if decision == "queue_owner":
            state["owner_queue"].append(event)
        elif decision == "wake_muse" and quiet:
            entry["route"] = "wake_deferred_quiet_hours"
            state["pending_wake"].append(event)
        routed.append(entry)
    state["cursor"] = len(events)
    state["seen_ids"] = sorted(seen)

    # Morning: accumulated deferred wakes fire as one batched wake/digest.
    digest = []
    if not quiet and state["pending_wake"]:
        digest = [e["id"] for e in state["pending_wake"]]
        state["pending_wake"] = []

    wake_ids = [r["id"] for r in routed if r["route"] == "wake_muse"] + digest
    decision = {
        "decision": "wake" if wake_ids else "silent",
        "reason": ("meaningful events: " + ",".join(wake_ids)) if wake_ids
                  else "no event crossed the wake threshold",
        "quiet_hours": quiet,
        "routed": routed,
        "morning_digest_event_ids": digest,
        "owner_queue_ids": [e["id"] for e in state["owner_queue"]],
        "cursor": state["cursor"],
    }
    state["log"].append({"at": now.isoformat(), **decision})
    save_state(Path(state_path), state)
    return decision


if __name__ == "__main__":
    import sys
    inbox = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("mock_inbox.json")
    state = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).with_name("state.json")
    now = datetime.fromisoformat(sys.argv[3]) if len(sys.argv) > 3 else datetime.now().astimezone()
    print(json.dumps(poll(inbox, state, now), indent=2))
