"""Example authenticated GET helper for the Muse-Land event inbox (W10).

PLACEHOLDERS ONLY — do not run as-is. No real host, key or path.
Pattern follows the Muse custom-connector helper: the credential lives in
the registered connection `custom.muse-land-inbox`; this script only ever
holds a surrogate, which Muse swaps for the real Bearer key on an approved
request to the registered host. Redirects are disabled so the credential
cannot be forwarded to another host.
"""

import json
import sys
import urllib.request

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

INBOX_HOST = "<INBOX_API_HOST>"          # placeholder, e.g. inbox.example.com
EVENTS_PATH = "/<EVENTS_PATH>"           # placeholder, from W7 spec
CONNECTION = "custom.muse-land-inbox"    # proposed registration name


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


def fetch_events(since_version=None):
    url = f"https://{INBOX_HOST}{EVENTS_PATH}"
    if since_version is not None:
        url += f"?since={since_version}"
    request = urllib.request.Request(url, method="GET")
    # Places the surrogate as: Authorization: Bearer <surrogate>
    add_surrogate_to_request(request, CONNECTION, allowed_hosts=[INBOX_HOST])
    opener = urllib.request.build_opener(NoRedirect())
    with opener.open(request, timeout=30) as response:
        return read_json_response(response)


if __name__ == "__main__":
    raise SystemExit("Placeholder example only — W10 performs no live requests.")
