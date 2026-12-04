#!/usr/bin/env bash
set -Eeuo pipefail

LOG_FILE="/var/log/itg004-bootstrap.log"
exec > >(tee -a "$LOG_FILE") 2>&1

echo "===== ITG-004 VM bootstrap started: $(date -Is) ====="

if [[ "$EUID" -ne 0 ]]; then
  echo "This bootstrap must run as root."
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive

echo "[1/7] Updating Ubuntu package indexes..."
apt-get update

echo "[2/7] Installing web-server and deployment packages..."
apt-get install -y apache2 nginx git rsync curl

echo "[3/7] Configuring Apache on loopback port 8080..."
cat > /etc/apache2/ports.conf <<'EOF'
Listen 127.0.0.1:8080
EOF

cat > /etc/apache2/sites-available/itg004.conf <<'EOF'
<VirtualHost 127.0.0.1:8080>
    ServerName localhost
    DocumentRoot /var/www/html

    <Directory /var/www/html>
        Options -Indexes +FollowSymLinks
        AllowOverride None
        Require all granted
    </Directory>

    ErrorLog ${APACHE_LOG_DIR}/itg004-error.log
    CustomLog ${APACHE_LOG_DIR}/itg004-access.log combined
</VirtualHost>
EOF

a2dissite 000-default.conf || true
a2ensite itg004.conf

echo "[4/7] Configuring Nginx as the public reverse proxy..."
cat > /etc/nginx/sites-available/itg004 <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF

rm -f /etc/nginx/sites-enabled/default
ln -sfn /etc/nginx/sites-available/itg004 /etc/nginx/sites-enabled/itg004

echo "[5/7] Preparing the application and backup directories..."
mkdir -p /var/www/html
mkdir -p /var/backups/itg004
if [[ ! -f /var/www/html/index.html ]]; then
  cat > /var/www/html/index.html <<'EOF'
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>ITG-004 Server Ready</title></head>
<body><h1>ITG-004 server is ready</h1><p>Application deployment is pending.</p></body>
</html>
EOF
fi
chown -R www-data:www-data /var/www/html
find /var/www/html -type d -exec chmod 755 {} \;
find /var/www/html -type f -exec chmod 644 {} \;

echo "[6/7] Validating configurations..."
apache2ctl configtest
nginx -t

echo "[7/7] Enabling and starting services..."
systemctl enable apache2 nginx
systemctl restart apache2
systemctl restart nginx

touch /var/lib/itg004-bootstrap-complete
echo "===== ITG-004 VM bootstrap completed: $(date -Is) ====="
