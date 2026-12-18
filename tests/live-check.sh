#!/usr/bin/env bash
# Reads HTTP status codes from the live sites. It changes nothing.
#   Part 1: narprafoods.com must answer correctly (fails the run if not).
#   Part 2: dumplingdynasty.in is recorded as it is today, for the domain
#           consolidation baseline (never fails the run).
set -uo pipefail
PRIMARY="https://narprafoods.com"
OLD="dumplingdynasty.in"
OUT="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
fail=0
code() { curl -s -o /dev/null -m 20 -A "VDD-live-check" -w '%{http_code}' "$1" || echo 000; }
hop()  { curl -s -o /dev/null -m 20 -A "VDD-live-check" -w '%{http_code} -> %{redirect_url}' "$1" || echo "000 -> "; }

{
  echo "## narprafoods.com: $(date -u '+%Y-%m-%d %H:%M UTC')"
  echo
  echo "| Address | Expected | Got | Result |"
  echo "| --- | --- | --- | --- |"
} >> "$OUT"
expect() {
  local got; got="$(code "$PRIMARY$1")"
  local res="pass"; [ "$got" = "$2" ] || { res="FAIL"; fail=1; }
  echo "| $1 | $2 | $got | $res |" >> "$OUT"
}
for p in / /menu /contact /outlets /outlets/kalinganagar /outlets/patia /outlets/saheednagar /outlets/cuttack /outlets/jatni /blog /blog/thukpa-winter-comfort-food /terms /robots.txt /sitemap.xml /admin /scan-and-order /vdd-elite; do expect "$p" 200; done
for p in /no-such-page /blog/no-such-post /outlets/no-such-outlet /menu/extra; do expect "$p" 404; done
expect /menu/ 301

{
  echo
  echo "## $OLD as it answers today (baseline only)"
  echo
  echo "| Address | Status and redirect target |"
  echo "| --- | --- |"
} >> "$OUT"
for scheme in http https; do
  for host in "$OLD" "www.$OLD"; do
    for p in / /menu /contact /outlets/jatni /blog /robots.txt /sitemap.xml /no-such-page; do
      echo "| $scheme://$host$p | $(hop "$scheme://$host$p") |" >> "$OUT"
    done
  done
done
[ "$OUT" = /dev/stdout ] || cat "$OUT"
exit $fail
