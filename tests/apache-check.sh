#!/usr/bin/env bash
# Serves dist/ through a local Apache using the site's own .htaccess and checks
# status codes. Needs apache2 installed. Usage: tests/apache-check.sh [port]
set -euo pipefail
PORT="${1:-8089}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
cat > "$WORK/httpd.conf" <<CONF
ServerRoot "$WORK"
PidFile "$WORK/httpd.pid"
Listen 127.0.0.1:$PORT
ServerName localhost
LoadModule mpm_event_module /usr/lib/apache2/modules/mod_mpm_event.so
LoadModule authz_core_module /usr/lib/apache2/modules/mod_authz_core.so
LoadModule authz_host_module /usr/lib/apache2/modules/mod_authz_host.so
LoadModule access_compat_module /usr/lib/apache2/modules/mod_access_compat.so
LoadModule dir_module /usr/lib/apache2/modules/mod_dir.so
LoadModule mime_module /usr/lib/apache2/modules/mod_mime.so
LoadModule rewrite_module /usr/lib/apache2/modules/mod_rewrite.so
LoadModule expires_module /usr/lib/apache2/modules/mod_expires.so
TypesConfig /etc/mime.types
ErrorLog "$WORK/error.log"
DocumentRoot "$ROOT/dist"
<Directory "$ROOT/dist">
  AllowOverride All
  Require all granted
</Directory>
CONF
apache2 -f "$WORK/httpd.conf" -k start
cleanup() {
  [ -n "${HOLD:-}" ] && sleep "$HOLD"
  apache2 -f "$WORK/httpd.conf" -k stop >/dev/null 2>&1 || true
  for _ in 1 2 3 4 5 6 7 8 9 10; do [ -f "$WORK/httpd.pid" ] || break; sleep 0.5; done
}
trap cleanup EXIT
sleep 1
fail=0
check() { # path expected-status [text that must appear | Location that must match]
  local out status
  out="$(curl -s -o "$WORK/body" -D "$WORK/head" -w '%{http_code}' "http://127.0.0.1:$PORT$1")"
  status="$out"
  if [ "$status" != "$2" ]; then echo "FAIL $1 -> $status (expected $2)"; fail=1; return; fi
  if [ -n "${3:-}" ] && ! grep -qF "$3" "$WORK/body" "$WORK/head"; then echo "FAIL $1 missing: $3"; fail=1; return; fi
  echo "ok   $1 -> $status"
}
check / 200 'rel="canonical" href="https://narprafoods.com/"'
check /menu 200 'Garlic Noodles'
check /menu/ 301 "Location: http://127.0.0.1:$PORT/menu"
check /outlets 200 'href="https://narprafoods.com/outlets"'
check /outlets/jatni 200 'Kolkata Sweet Lane'
check /outlets/kalinganagar 200 'Mo:Mo in Kalinganagar'
check /blog 200 'href="https://narprafoods.com/blog"'
check /blog/thukpa-winter-comfort-food 200 'href="https://narprafoods.com/blog/thukpa-winter-comfort-food"'
check /contact 200 'href="https://narprafoods.com/contact"'
check /terms 200
check /robots.txt 200 'Sitemap:'
check /sitemap.xml 200 '<urlset'
check /googlea66463051f30a63.html 200 'google-site-verification'
check /images/logo-circle.png 200
check /admin 200 'noindex, nofollow'
check /scan-and-order 200 '<div id="root"></div>'
check /vdd-elite 200 '<div id="root"></div>'
check '/vdd-elite?code=ABC' 200 '<div id="root"></div>'
check /calculator 200 '<div id="root"></div>'
check /no-such-page 404 'Page not found'
check /no-such-page 404 'noindex'
check /blog/no-such-post 404 'Page not found'
check /outlets/no-such-outlet 404 'Page not found'
check /menu/extra 404 'Page not found'
check /outlets/jatni/extra 404 'Page not found'
check /wp-login.php 404 'Page not found'
check /shell 200 '<div id="root"></div>'
exit $fail
