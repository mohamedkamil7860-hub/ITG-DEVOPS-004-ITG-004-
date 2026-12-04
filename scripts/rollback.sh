#!/bin/bash
set -euo pipefail
 
WEB_ROOT="/var/www/html"
LATEST_FILE="/var/backups/itg004/latest"
 
if [ ! -f "$LATEST_FILE" ]; then
  echo "No previous deployment backup is recorded." >&2
  exit 1
fi
 
BACKUP_DIR="$(cat "$LATEST_FILE")"
if [ ! -d "$BACKUP_DIR" ]; then
  echo "Backup directory not found: $BACKUP_DIR" >&2
  exit 1
fi
 
FAILED_DIR="/var/backups/itg004/failed-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$FAILED_DIR"
cp -a "$WEB_ROOT/." "$FAILED_DIR/" 2>/dev/null || true
 
find "$WEB_ROOT" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
cp -a "$BACKUP_DIR/." "$WEB_ROOT/"
chown -R azureuser:www-data "$WEB_ROOT"
find "$WEB_ROOT" -type d -exec chmod 2775 {} \;
find "$WEB_ROOT" -type f -exec chmod 0664 {} \;
 
/usr/local/sbin/itg004-health-check
echo "Rollback completed from: $BACKUP_DIR"