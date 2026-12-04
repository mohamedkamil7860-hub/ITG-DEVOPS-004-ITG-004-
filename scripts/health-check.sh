#!/usr/bin/env bash
set -Eeuo pipefail

NGINX_URL="${1:-http://127.0.0.1/}"
APACHE_URL="${2:-http://127.0.0.1:8080/}"

echo "Checking Nginx public-facing endpoint: $NGINX_URL"
curl --fail --silent --show-error "$NGINX_URL" >/dev/null

echo "Checking Apache backend endpoint: $APACHE_URL"
curl --fail --silent --show-error "$APACHE_URL" >/dev/null

echo "HEALTH CHECK PASSED: Nginx and Apache are responding."
