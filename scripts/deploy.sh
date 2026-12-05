#!/usr/bin/env bash
set -Eeuo pipefail

# ==========================================
# ITG-004 APPLICATION DEPLOYMENT SCRIPT
# ==========================================

SOURCE_DIR="${1:-}"

WEB_ROOT="/var/www/html"
BACKUP_ROOT="/var/backups/itg004"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="$BACKUP_ROOT/$TIMESTAMP"
STAGE_DIR="/tmp/itg004-stage-$TIMESTAMP"

DEPLOY_SUCCESS=false
BACKUP_CREATED=false

# ==========================================
# 1. Validate execution
# ==========================================

if [[ "$EUID" -ne 0 ]]; then
    echo "ERROR: Run this script using sudo."
    exit 1
fi

if [[ -z "$SOURCE_DIR" || ! -d "$SOURCE_DIR" ]]; then
    echo "Usage: sudo bash deploy.sh /path/to/build"
    exit 1
fi

SOURCE_DIR="$(realpath "$SOURCE_DIR")"

echo "=========================================="
echo "ITG-004 Deployment Started"
echo "Time: $(date -Is)"
echo "Source: $SOURCE_DIR"
echo "=========================================="

# ==========================================
# 2. Validate application structure
# ==========================================

echo "[1/7] Validating application..."

if [[ ! -f "$SOURCE_DIR/index.html" ]]; then
    echo "ERROR: index.html missing."
    exit 1
fi

if [[ ! -f "$SOURCE_DIR/css/styles.css" ]]; then
    echo "ERROR: css/styles.css missing."
    exit 1
fi

if [[ ! -d "$SOURCE_DIR/js" ]]; then
    echo "ERROR: js directory missing."
    exit 1
fi

# ==========================================
# 3. Prepare directories
# ==========================================

echo "[2/7] Preparing deployment directories..."

mkdir -p "$BACKUP_ROOT"
mkdir -p "$STAGE_DIR"
mkdir -p "$WEB_ROOT"

# ==========================================
# 4. Stage new release
# ==========================================

echo "[3/7] Staging application..."

rsync -a --delete "$SOURCE_DIR/" "$STAGE_DIR/"

# ==========================================
# 5. Back up current release
# ==========================================

echo "[4/7] Creating backup..."

if [[ -f "$WEB_ROOT/index.html" ]]; then
    mkdir -p "$BACKUP_DIR"
    rsync -a "$WEB_ROOT/" "$BACKUP_DIR/"
    BACKUP_CREATED=true
    echo "Backup created: $BACKUP_DIR"
else
    echo "No previous application release found."
fi

# ==========================================
# 6. Deploy and verify
# ==========================================

restore_previous_release() {

    echo "Deployment failed. Starting recovery..."

    if [[ "$BACKUP_CREATED" == true ]]; then
        rsync -a --delete "$BACKUP_DIR/" "$WEB_ROOT/"
        echo "Previous application restored."
    else
        echo "No previous release available."
    fi

    chown -R www-data:www-data "$WEB_ROOT"
    find "$WEB_ROOT" -type d -exec chmod 755 {} \;
    find "$WEB_ROOT" -type f -exec chmod 644 {} \;

    systemctl reload apache2 || true
    systemctl reload nginx || true
}

trap '
    STATUS=$?
    if [[ "$DEPLOY_SUCCESS" != true ]]; then
        restore_previous_release
    fi
    rm -rf "$STAGE_DIR"
    exit "$STATUS"
' EXIT

echo "[5/7] Deploying application..."

rsync -a --delete "$STAGE_DIR/" "$WEB_ROOT/"

chown -R www-data:www-data "$WEB_ROOT"
find "$WEB_ROOT" -type d -exec chmod 755 {} \;
find "$WEB_ROOT" -type f -exec chmod 644 {} \;

# ==========================================
# 7. Health checks
# ==========================================

echo "[6/7] Checking services..."

apache2ctl configtest
nginx -t

systemctl reload apache2
systemctl reload nginx

echo "[7/7] Running application health check..."

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

bash "$SCRIPT_DIR/health-check.sh"

DEPLOY_SUCCESS=true

echo "=========================================="
echo "ITG-004 Deployment Successful"
echo "Deployment time: $(date -Is)"
echo "Application: $WEB_ROOT"
echo "=========================================="
