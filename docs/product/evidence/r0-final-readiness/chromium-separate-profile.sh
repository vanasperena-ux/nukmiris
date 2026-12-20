#!/usr/bin/env bash
set -euo pipefail
: "${R0_DIAGNOSTIC_BROWSER_ROOT:?set an isolated browser root}"
profile=$(mktemp -d "$R0_DIAGNOSTIC_BROWSER_ROOT/chromium.XXXXXXXX")
args=()
for arg in "$@"; do
 case "$arg" in --user-data-dir=*) args+=("--user-data-dir=$profile");; *) args+=("$arg");; esac
done
exec /usr/bin/chromium "${args[@]}"
