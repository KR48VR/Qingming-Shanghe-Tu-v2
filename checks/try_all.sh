#!/usr/bin/env bash
# Runs every try-out, one after another, against the built site, and prints each pass mark with its result.
# Usage:  checks/try_all.sh                 tries the "site" folder as it is here
#         checks/try_all.sh <web address>   tries a live address instead
# One command for all of them, so that no try-out is left unrun after a change.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; root="$(dirname "$here")"; shots="${SHOTS:-$here/shots}"; mkdir -p "$shots"
url="${1:-}"
if [ -z "$url" ]; then
  python3 -m http.server 8765 --bind 127.0.0.1 --directory "$root/site" > /dev/null 2>&1 & server=$!
  trap 'kill $server 2> /dev/null' EXIT; sleep 1; url=http://127.0.0.1:8765/index.html
fi
for t in try_site try_new try_apart try_layers try_flight try_map try_long try_places try_moving try_unroll; do
  node "$here/$t.js" "$url" "$shots" > "$shots/$t.json" 2> "$shots/$t.err" || echo "$t stopped before it finished (see $shots/$t.err)"
done
node "$here/verdict.js" "$shots"
