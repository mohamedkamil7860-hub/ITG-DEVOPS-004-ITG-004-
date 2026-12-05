#!/usr/bin/env bash
set -Eeuo pipefail

LOG_FILE="/var/log/itg004-bootstrap.log"
exec > >(tee -a "$LOG_FILE") 2>&1

echo "===== ITG-004 VM setup started: $(date -Is) ====="

if [[ "$EUID" -ne 0 ]]; then
    echo "ERROR: This script must run as root."
    exit 1
fi

export DEBIAN_FRONTEND=noninteractive

# 1. Configure SSH access for all approved users/services
echo "[1/8] Configuring SSH access..."

VM_ADMIN_USER="azureuser"
SSH_DIR="/home/${VM_ADMIN_USER}/.ssh"
AUTHORIZED_KEYS="${SSH_DIR}/authorized_keys"

if ! id "$VM_ADMIN_USER" >/dev/null 2>&1; then
    echo "ERROR: User ${VM_ADMIN_USER} does not exist."
    exit 1
fi

install -d -m 700 -o "$VM_ADMIN_USER" -g "$VM_ADMIN_USER" "$SSH_DIR"

touch "$AUTHORIZED_KEYS"
chown "$VM_ADMIN_USER:$VM_ADMIN_USER" "$AUTHORIZED_KEYS"
chmod 600 "$AUTHORIZED_KEYS"

SSH_PUBLIC_KEYS=(
    "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIInH2rQQr0NW6MAebfz4oZulw943z+L0jna9d6n9LICD itg004-azure-admin"
    "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKrOJ21s6TAAmsdjaG0cpMr/nPDADQJSFrGqtTechEJ3 mano-itg004"
    "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAILzfrfriZmboHX5nIBzshKFqc7GpDu9zHC44J7XPTd8y itg-asset-portal-deploy"
)

for PUBLIC_KEY in "${SSH_PUBLIC_KEYS[@]}"; do
    if ! grep -qxF "$PUBLIC_KEY" "$AUTHORIZED_KEYS"; then
        echo "$PUBLIC_KEY" >> "$AUTHORIZED_KEYS"
    fi
done

chown "$VM_ADMIN_USER:$VM_ADMIN_USER" "$AUTHORIZED_KEYS"
chmod 600 "$AUTHORIZED_KEYS"

echo "Configured SSH keys: ${#SSH_PUBLIC_KEYS[@]}"

# 2. Install required packages
echo "[2/8] Installing packages..."

apt-get update

apt-get install -y \
    nginx \
    apache2 \
    rsync \
    curl

# 3. Configure Apache on localhost:8080
echo "[3/8] Configuring Apache..."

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

# 4. Configure Nginx reverse proxy
echo "[4/8] Configuring Nginx..."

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

# 5. Prepare the web root
echo "[5/8] Preparing application directory..."

mkdir -p /var/www/html

cat > /var/www/html/index.html <<'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>ITG-004 Server</title>
</head>
<body>
    <h1>ITG-004 Server Ready</h1>
    <p>Waiting for application deployment through GitHub Actions.</p>
</body>
</html>
EOF

chown -R www-data:www-data /var/www/html

find /var/www/html -type d -exec chmod 755 {} \;
find /var/www/html -type f -exec chmod 644 {} \;

# 6. Validate configurations
echo "[6/8] Validating configurations..."

apache2ctl configtest
nginx -t

# 7. Enable and start services
echo "[7/8] Starting services..."

systemctl enable apache2 nginx
systemctl restart apache2
systemctl restart nginx

systemctl is-active --quiet apache2
systemctl is-active --quiet nginx

# 8. Verify server response
echo "[8/8] Testing web server..."

curl --fail --silent --show-error \
    http://127.0.0.1:8080/ >/dev/null

curl --fail --silent --show-error \
    http://127.0.0.1/ >/dev/null

touch /var/lib/itg004-bootstrap-complete

echo "===== ITG-004 VM setup completed: $(date -Is) ====="
echo "SSH: Three approved public keys configured"
echo "Apache: 127.0.0.1:8080"
echo "Nginx: port 80"
echo "Document root: /var/www/html"