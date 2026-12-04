#!/usr/bin/env bash
set -Eeuo pipefail

SOURCE_DIR="${1:-}"

if [[ "$EUID" -ne 0 ]]; then
  echo "Run this script with sudo."
  exit 1
fi

if [[ -z "$SOURCE_DIR" || ! -d "$SOURCE_DIR" ]]; then
  echo "Usage: sudo bash scripts/deploy.sh /absolute/path/to/app"
  exit 1
fi

for required_file in index.html styles.css app.js; do
  if [[ ! -f "$SOURCE_DIR/$required_file" ]]; then
    echo "Required application file is missing: $required_file"
    exit 1
  fi
done

WEB_ROOT="/var/www/html"
BACKUP_ROOT="/var/backups/itg004"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
STAGE_DIR="$(mktemp -d)"

cleanup() {
  rm -rf "$STAGE_DIR"
}
trap cleanup EXIT

mkdir -p "$BACKUP_ROOT"
rsync -a "$SOURCE_DIR/" "$STAGE_DIR/"

if [[ -n "$(find "$WEB_ROOT" -mindepth 1 -maxdepth 1 -print -quit)" ]]; then
  mkdir -p "$BACKUP_ROOT/$TIMESTAMP"
  rsync -a "$WEB_ROOT/" "$BACKUP_ROOT/$TIMESTAMP/"
fi

rsync -a --delete "$STAGE_DIR/" "$WEB_ROOT/"
chown -R www-data:www-data "$WEB_ROOT"
find "$WEB_ROOT" -type d -exec chmod 755 {} \;
find "$WEB_ROOT" -type f -exec chmod 644 {} \;

apache2ctl configtest
nginx -t
systemctl reload apache2
systemctl reload nginx

bash "$(dirname "$0")/health-check.sh"

echo "Application deployment completed."
echo "Backup (if a previous site existed): $BACKUP_ROOT/$TIMESTAMP"
