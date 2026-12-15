#!/usr/bin/env bash
# Scans the repo for details that shouldn't be shared: account IDs, emails, and anything on your private denylist.
# Usage: ./scripts/check-anonymized.sh     (exit code 1 if anything is found)
set -uo pipefail
cd "$(dirname "$0")/.."

found=0
files=$(git ls-files --cached --others --exclude-standard 2>/dev/null || find . -type f -not -path './.git/*')
files=$(printf '%s\n' "$files" | grep -v -E '^(\./)?(scripts/check-anonymized\.sh|\.anonymize-denylist(\.example)?|\.anonymize-allow|LICENSE)$')

# Strings you publish on purpose (e.g. referral links) are removed before the denylist check.
allowed=()
if [ -f .anonymize-allow ]; then
  while IFS= read -r a || [ -n "$a" ]; do
    a="${a%%#*}"; a="$(echo "$a" | xargs)"
    [ -n "$a" ] && allowed+=("$a")
  done < .anonymize-allow
fi

check() {
  local label="$1" pattern="$2" allow="${3:-}"
  local hits
  hits=$(printf '%s\n' "$files" | tr '\n' '\0' | xargs -0 grep -n -I -E -o "$pattern" 2>/dev/null || true)
  if [ -n "$allow" ] && [ -n "$hits" ]; then
    # drop allowed values (test fixtures) — match on the value after "file:line:"
    hits=$(printf '%s\n' "$hits" | awk -F: -v re="$allow" '{v=$0; sub(/^[^:]*:[^:]*:/, "", v); if (v !~ re) print}')
  fi
  if [ -n "$hits" ]; then
    echo "✗ $label"
    printf '%s\n' "$hits" | sed 's/^/    /'
    found=1
  fi
}

check "Slack channel/user IDs" '\b[CUGD]0[A-Z0-9]{8,}\b'
check "Google Drive / Docs IDs" '\b(1[A-Za-z0-9_-]{32,}|0A[A-Za-z0-9_-]{15,}PVA)\b'
check "Connection IDs (UUIDs)" '\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b'
check "Email addresses" '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' '@(example\.com|acme\.com|globex\.com|other\.com)$|^x@gmail\.com$'
check "Slack/API tokens" '\b(xox[abprs]-[A-Za-z0-9-]+|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{35})\b'

if [ -f .anonymize-denylist ]; then
  while IFS= read -r term || [ -n "$term" ]; do
    term="${term%%#*}"; term="$(echo "$term" | xargs)"
    [ -z "$term" ] && continue
    hits=$(printf '%s\n' "$files" | tr '\n' '\0' | xargs -0 grep -n -I -i -F "$term" 2>/dev/null || true)
    if [ -n "$hits" ] && [ "${#allowed[@]}" -gt 0 ]; then
      kept=""
      while IFS= read -r h; do
        rest="$h"
        for a in "${allowed[@]}"; do rest="${rest//"$a"/}"; done
        if printf '%s' "$rest" | grep -q -i -F "$term"; then kept+="$h"$'\n'; fi
      done <<< "$hits"
      hits="${kept%$'\n'}"
    fi
    if [ -n "$hits" ]; then
      echo "✗ Denylisted term: $term"
      printf '%s\n' "$hits" | sed 's/^/    /'
      found=1
    fi
  done < .anonymize-denylist
else
  echo "• No .anonymize-denylist found. Copy .anonymize-denylist.example to add your own names and domains."
fi

if [ "$found" -eq 0 ]; then
  echo "✓ Nothing personal found."
fi
exit "$found"
