#!/bin/bash
set -euo pipefail
 
URL="${1:-http://127.0.0.1/}"
ATTEMPTS="${2:-10}"
DELAY="${3:-3}"
 
for attempt in $(seq 1 "$ATTEMPTS"); do
  if curl --fail --silent --show-error --max-time 5 "$URL" >/dev/null; then
    echo "Health check passed: $URL"
    exit 0
  fi
  echo "Health check attempt $attempt/$ATTEMPTS failed."
  sleep "$DELAY"
done
 
echo "Health check failed: $URL"
exit 1