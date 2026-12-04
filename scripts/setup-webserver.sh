
#!/usr/bin/env bash
set -Eeuo pipefail

LOG_FILE="/var/log/itg004-bootstrap.log"
exec > >(tee -a "$LOG_FILE") 2>&1

echo "===== ITG-004 bootstrap started: $(date -Is) ====="

if [[ "$EUID" -ne 0 ]]; then
    echo "ERROR: Run this script as root."
    exit 1
fi

export DEBIAN_FRONTEND=noninteractive

# --------------------------------------------------
# 1. Install required packages
# --------------------------------------------------

echo "[1/8] Installing Nginx, Apache, Git and rsync..."

apt-get update

apt-get install -y \
    nginx \
    apache2 \
    git \
    rsync \
    curl

# --------------------------------------------------
# 2. Configure Apache on localhost:8080
# --------------------------------------------------

echo "[2/8] Configuring Apache..."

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

# --------------------------------------------------
# 3. Configure Nginx reverse proxy
# --------------------------------------------------

echo "[3/8] Configuring Nginx..."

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

ln -sfn \
    /etc/nginx/sites-available/itg004 \
    /etc/nginx/sites-enabled/itg004

# --------------------------------------------------
# 4. Clone the GitHub develop branch
# --------------------------------------------------

echo "[4/8] Cloning ITG-004 repository..."

APP_REPO="https://github.com/mohamedkamil7860-hub/ITG-DEVOPS-004-ITG-004-.git"
APP_BRANCH="develop"
APP_DIR="/opt/itg004"

if [[ ! -d "$APP_DIR/.git" ]]; then

    rm -rf "$APP_DIR"

    git clone \
        --branch "$APP_BRANCH" \
        --single-branch \
        "$APP_REPO" \
        "$APP_DIR"

else

    git -C "$APP_DIR" fetch origin "$APP_BRANCH"

    git -C "$APP_DIR" checkout "$APP_BRANCH"

    git -C "$APP_DIR" reset --hard "origin/$APP_BRANCH"

fi

# --------------------------------------------------
# 5. Verify application source
# --------------------------------------------------

echo "[5/8] Checking application files..."

APP_SOURCE="$APP_DIR/app"

if [[ ! -d "$APP_SOURCE" ]]; then
    echo "ERROR: app directory not found."
    exit 1
fi

if [[ ! -f "$APP_SOURCE/index.html" ]]; then
    echo "ERROR: app/index.html not found."
    exit 1
fi

# --------------------------------------------------
# 6. Deploy application into Apache document root
# --------------------------------------------------

echo "[6/8] Deploying application..."

mkdir -p /var/www/html

rsync -a --delete "$APP_SOURCE/" /var/www/html/

chown -R www-data:www-data /var/www/html

find /var/www/html -type d -exec chmod 755 {} \;
find /var/www/html -type f -exec chmod 644 {} \;

# --------------------------------------------------
# 7. Validate and start web servers
# --------------------------------------------------

echo "[7/8] Validating web-server configuration..."

apache2ctl configtest
nginx -t

systemctl enable apache2 nginx

systemctl restart apache2
systemctl restart nginx

# --------------------------------------------------
# 8. Verify deployment and mark completion
# --------------------------------------------------

echo "[8/8] Checking deployed application..."

curl --fail --silent --show-error \
    http://127.0.0.1:8080/ >/dev/null

curl --fail --silent --show-error \
    http://127.0.0.1/ >/dev/null

touch /var/lib/itg004-bootstrap-complete

echo "===== ITG-004 bootstrap completed: $(date -Is) ====="
echo "Application branch: $APP_BRANCH"
echo "Application source: $APP_SOURCE"
echo "Website root: /var/www/html"
