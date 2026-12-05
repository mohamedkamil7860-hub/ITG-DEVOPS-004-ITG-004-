#!/usr/bin/env bash
set -Eeuo pipefail

# ==========================================
# ITG-004 APPLICATION ROLLBACK
# ==========================================

BACKUP_ROOT="/var/backups/itg004"
WEB_ROOT="/var/www/html"

AUTO_CONFIRM=false

# ==========================================
# 1. Check execution permissions
# ==========================================

if [[ "$EUID" -ne 0 ]]; then
    echo "ERROR: Run this script using sudo."
    exit 1
fi

# ==========================================
# 2. Read arguments
# ==========================================

if [[ "${1:-}" == "--yes" ]]; then
    AUTO_CONFIRM=true
elif [[ $# -gt 0 ]]; then
    echo "Usage: sudo bash rollback.sh [--yes]"
    exit 1
fi

echo "=========================================="
echo "ITG-004 Rollback Started"
echo "Time: $(date -Is)"
echo "=========================================="

# ==========================================
# 3. Find latest backup
# ==========================================

if [[ ! -d "$BACKUP_ROOT" ]]; then
    echo "ERROR: Backup directory does not exist."
    exit 1
fi

LATEST_BACKUP="$(
    find "$BACKUP_ROOT" \
        -mindepth 1 \
        -maxdepth 1 \
        -type d \
        -printf '%f\n' |
    grep -E '^[0-9]{8}_[0-9]{6}$' |
    sort -r |
    head -n 1 || true
)"

if [[ -z "$LATEST_BACKUP" ]]; then
    echo "ERROR: No previous release backup found."
    exit 1
fi

BACKUP_DIR="$BACKUP_ROOT/$LATEST_BACKUP"

if [[ ! -f "$BACKUP_DIR/index.html" ]]; then
    echo "ERROR: Backup does not contain index.html."
    exit 1
fi

echo "Selected backup: $BACKUP_DIR"

# ==========================================
# 4. Confirm rollback
# ==========================================

if [[ "$AUTO_CONFIRM" == false ]]; then

    read -r -p "Type YES to restore this backup: " CONFIRM

    if [[ "$CONFIRM" != "YES" ]]; then
        echo "Rollback cancelled."
        exit 0
    fi

fi

# ==========================================
# 5. Save current release
# ==========================================

PRE_ROLLBACK="$BACKUP_ROOT/pre-rollback-$(date +%Y%m%d_%H%M%S)"

mkdir -p "$PRE_ROLLBACK"

if [[ -d "$WEB_ROOT" ]]; then
    rsync -a "$WEB_ROOT/" "$PRE_ROLLBACK/"
fi

echo "Current release saved: $PRE_ROLLBACK"

# ==========================================
# 6. Restore previous release
# ==========================================

echo "Restoring previous application..."

rsync -a --delete "$BACKUP_DIR/" "$WEB_ROOT/"

chown -R www-data:www-data "$WEB_ROOT"

find "$WEB_ROOT" -type d -exec chmod 755 {} \;
find "$WEB_ROOT" -type f -exec chmod 644 {} \;

# ==========================================
# 7. Validate and reload services
# ==========================================

echo "Validating web-server configuration..."

apache2ctl configtest
nginx -t

systemctl reload apache2
systemctl reload nginx

# ==========================================
# 8. Run health check
# ==========================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

bash "$SCRIPT_DIR/health-check.sh"

echo "=========================================="
echo "ROLLBACK SUCCESSFUL"
echo "Restored release: $LATEST_BACKUP"
echo "=========================================="