#!/usr/bin/env bash
set -Eeuo pipefail

# ==========================================
# ITG-004 HEALTH CHECK
# ==========================================

NGINX_URL="${1:-http://127.0.0.1/}"
APACHE_URL="${2:-http://127.0.0.1:8080/}"

echo "=========================================="
echo "ITG-004 Health Check Started"
echo "=========================================="

# 1. Check Apache service
echo "[1/5] Checking Apache service..."

if ! systemctl is-active --quiet apache2; then
    echo "ERROR: Apache is not running."
    exit 1
fi

echo "Apache service: RUNNING"

# 2. Check Nginx service
echo "[2/5] Checking Nginx service..."

if ! systemctl is-active --quiet nginx; then
    echo "ERROR: Nginx is not running."
    exit 1
fi

echo "Nginx service: RUNNING"

# 3. Check Apache backend
echo "[3/5] Checking Apache backend..."

APACHE_STATUS=$(curl \
    --silent \
    --output /dev/null \
    --write-out "%{http_code}" \
    --max-time 10 \
    "$APACHE_URL")

if [[ "$APACHE_STATUS" != "200" ]]; then
    echo "ERROR: Apache returned HTTP $APACHE_STATUS."
    exit 1
fi

echo "Apache HTTP status: $APACHE_STATUS"

# 4. Check Nginx frontend
echo "[4/5] Checking Nginx frontend..."

NGINX_STATUS=$(curl \
    --silent \
    --output /dev/null \
    --write-out "%{http_code}" \
    --max-time 10 \
    "$NGINX_URL")

if [[ "$NGINX_STATUS" != "200" ]]; then
    echo "ERROR: Nginx returned HTTP $NGINX_STATUS."
    exit 1
fi

echo "Nginx HTTP status: $NGINX_STATUS"

# 5. Verify application homepage
echo "[5/5] Verifying application homepage..."

if ! curl --fail --silent --show-error \
    --max-time 10 "$NGINX_URL" | grep -qi "<html"; then
    echo "ERROR: Application homepage is not valid HTML."
    exit 1
fi

echo "Application homepage: ACCESSIBLE"

echo "=========================================="
echo "HEALTH CHECK PASSED"
echo "Apache: HEALTHY"
echo "Nginx: HEALTHY"
echo "Application: HEALTHY"
echo "=========================================="