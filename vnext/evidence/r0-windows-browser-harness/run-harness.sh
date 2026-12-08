#!/usr/bin/env bash
set -u
out=/workspace/work/harness-logs
export npm_config_cache=/workspace/work/npm-cache
export TMPDIR="$(mktemp -d /tmp/nukmiris-harness-validation.XXXXXXXX)"
printf '%s\n' "$TMPDIR" > "$out/temp-root"
{
 uname -sm
 node -v
 npm -v
 docker version --format '{{.Server.Version}}'
 chromium --version
 git rev-parse HEAD
 git rev-parse 'HEAD^{tree}'
} > "$out/environment.log" 2>&1
run() {
 local label="$1" code=0
 shift
 printf '%q ' "$@" > "$out/$label.command"
 printf '\n' >> "$out/$label.command"
 "$@" > "$out/$label.stdout" 2> "$out/$label.stderr" || code=$?
 printf '%s %s\n' "$label" "$code" >> "$out/status"
 find "$TMPDIR" -mindepth 1 -maxdepth 1 -name 'nukmiris-*' -printf '%f\n' > "$out/$label.leftovers"
 ps -eo pid=,stat=,args= | awk -v root="$TMPDIR/" '$2 !~ /^Z/ && index($0,"--user-data-dir=" root) && $3 ~ /chromium|chrome|edge/ { print $1, $2 }' > "$out/$label.browser-processes"
}
run build npm run build
run typecheck npm run typecheck
run scope npm run check:scope
for file in r0-parity final reminders browser-smoke capacity rc1 services; do
 case "$file" in browser-smoke) script=local/browser-smoke.mjs ;; *) script="local/$file-browser.mjs" ;; esac
 run "$file" timeout 160s node "$script" /usr/bin/chromium
done
run missing-browser timeout 45s node local/r0-parity-browser.mjs "$TMPDIR/no such chromium.exe"
run runtime npm run test:runtime
