#!/bin/bash
set -euo pipefail
 
SOURCE_DIR="${1:?Usage: deploy.sh /path/to/uploaded/app}"
WEB_ROOT="/var/www/html"
BACKUP_ROOT="/var/backups/itg004"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_DIR="$BACKUP_ROOT/$STAMP"
LATEST_FILE="$BACKUP_ROOT/latest"
 
if [ ! -d "$SOURCE_DIR" ]; then
  echo "Application source directory not found: $SOURCE_DIR" >&2
  exit 2
fi
 
mkdir -p "$BACKUP_DIR" "$BACKUP_ROOT"
if [ -d "$WEB_ROOT" ]; then
  cp -a "$WEB_ROOT/." "$BACKUP_DIR/"
fi
 
restore_previous() {
  echo "Restoring previous application files..."
  find "$WEB_ROOT" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
  cp -a "$BACKUP_DIR/." "$WEB_ROOT/"
  chown -R azureuser:www-data "$WEB_ROOT"
  find "$WEB_ROOT" -type d -exec chmod 2775 {} \;
  find "$WEB_ROOT" -type f -exec chmod 0664 {} \;
}
 
if ! cp -a "$SOURCE_DIR/." "$WEB_ROOT/"; then
  restore_previous
  exit 1
fi
 
chown -R azureuser:www-data "$WEB_ROOT"
find "$WEB_ROOT" -type d -exec chmod 2775 {} \;
find "$WEB_ROOT" -type f -exec chmod 0664 {} \;
 
if ! /usr/local/sbin/itg004-health-check; then
  restore_previous
  echo "Deployment health check failed; previous files restored." >&2
  exit 1
fi
 
printf '%s\n' "$BACKUP_DIR" > "$LATEST_FILE"
echo "Deployment completed. Backup: $BACKUP_DIR"