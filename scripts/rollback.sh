#!/usr/bin/env bash
set -Eeuo pipefail

if [[ "$EUID" -ne 0 ]]; then
  echo "Run this script with sudo."
  exit 1
fi

BACKUP_ROOT="/var/backups/itg004"
WEB_ROOT="/var/www/html"

if [[ ! -d "$BACKUP_ROOT" ]]; then
  echo "Backup directory does not exist."
  exit 1
fi

LATEST_BACKUP="$(
  find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d \
    -printf '%f\n' | grep -E '^[0-9]{8}_[0-9]{6}$' | sort -r | head -n 1
)"

if [[ -z "$LATEST_BACKUP" ]]; then
  echo "No timestamped release backup is available."
  exit 1
fi

BACKUP_DIR="$BACKUP_ROOT/$LATEST_BACKUP"
if [[ ! -f "$BACKUP_DIR/index.html" ]]; then
  echo "Selected backup does not contain index.html: $BACKUP_DIR"
  exit 1
fi

echo "Selected backup: $BACKUP_DIR"
read -r -p "Type YES to restore this backup: " CONFIRM
if [[ "$CONFIRM" != "YES" ]]; then
  echo "Rollback cancelled."
  exit 0
fi

PRE_ROLLBACK="$BACKUP_ROOT/pre-rollback-$(date +%Y%m%d_%H%M%S)"
mkdir -p "$PRE_ROLLBACK"
rsync -a "$WEB_ROOT/" "$PRE_ROLLBACK/"

rsync -a --delete "$BACKUP_DIR/" "$WEB_ROOT/"
chown -R www-data:www-data "$WEB_ROOT"
find "$WEB_ROOT" -type d -exec chmod 755 {} \;
find "$WEB_ROOT" -type f -exec chmod 644 {} \;

apache2ctl configtest
nginx -t
systemctl reload apache2
systemctl reload nginx
bash "$(dirname "$0")/health-check.sh"

echo "Rollback completed from $BACKUP_DIR"
echo "Pre-rollback copy saved at $PRE_ROLLBACK"
