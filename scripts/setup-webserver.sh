#!/bin/bash
set -euo pipefail
 
# Keep this value aligned with terraform variable admin_username.
DEPLOY_USER="azureuser"
WEB_ROOT="/var/www/html"
 
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y apache2 nginx curl
 
# Apache listens only on loopback port 8080.
cat > /etc/apache2/ports.conf <<'APACHE_PORTS'
Listen 127.0.0.1:8080
APACHE_PORTS
 
cat > /etc/apache2/sites-available/asset-portal.conf <<'APACHE_SITE'
<VirtualHost 127.0.0.1:8080>
    ServerName localhost
    DocumentRoot /var/www/html
 
    <Directory /var/www/html>
        Options -Indexes
        AllowOverride None
        Require all granted
    </Directory>
 
    ErrorLog ${APACHE_LOG_DIR}/asset-portal-error.log
    CustomLog ${APACHE_LOG_DIR}/asset-portal-access.log combined
</VirtualHost>
APACHE_SITE
 
a2dissite 000-default.conf || true
a2ensite asset-portal.conf
 
# Nginx is the public HTTP reverse proxy.
cat > /etc/nginx/sites-available/asset-portal <<'NGINX_SITE'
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
NGINX_SITE
 
rm -f /etc/nginx/sites-enabled/default
ln -sfn /etc/nginx/sites-available/asset-portal /etc/nginx/sites-enabled/asset-portal
 
# Create document root and allow the deployment account to update files.
mkdir -p "$WEB_ROOT"
chown -R "$DEPLOY_USER":www-data "$WEB_ROOT"
find "$WEB_ROOT" -type d -exec chmod 2775 {} \;
find "$WEB_ROOT" -type f -exec chmod 0664 {} \;
 
# Validate configuration before restarting services.
apache2ctl configtest
nginx -t
systemctl enable apache2 nginx
systemctl restart apache2
systemctl restart nginx
 
# Record bootstrap completion for later troubleshooting.
echo "ITG004 web server bootstrap completed" > /var/log/itg004-bootstrap-status.txt

cat > /usr/local/sbin/itg004-health-check <<'HEALTH'
#!/bin/bash
set -euo pipefail
curl --fail --silent --show-error --max-time 5 http://127.0.0.1/ >/dev/null
HEALTH
chmod 0755 /usr/local/sbin/itg004-health-check