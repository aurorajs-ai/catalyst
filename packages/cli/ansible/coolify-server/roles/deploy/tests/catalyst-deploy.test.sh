#!/bin/sh
# Runs roles/deploy/files/catalyst-deploy against a fake `curl` and `sleep` on the PATH.
# The fake curl records its argv and stdin; the script's state directory is a temp directory.
# Exit code 0 when every case passes. Usage: sh catalyst-deploy.test.sh
set -u

here=$(cd "$(dirname "$0")" && pwd)
script_src="$here/../files/catalyst-deploy"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

mkdir -p "$work/bin" "$work/state"
TOKEN='tok-SECRET-0123456789'
BETA_TOKEN='tok-BETA-9876543210'
printf '%s\n' "$TOKEN" > "$work/state/alpha.prod.token"
printf 'BACKEND_UUID=backenduuid1\nFRONTEND_UUID=frontenduuid2\n' > "$work/state/alpha.prod.apps"
# A second project on the same server with the same environment name: its own token and uuids.
printf '%s\n' "$BETA_TOKEN" > "$work/state/beta.prod.token"
printf 'BACKEND_UUID=betabackend7\nFRONTEND_UUID=betafrontend8\n' > "$work/state/beta.prod.apps"

# The script keeps its state in a fixed server path; point the copy under test at the temp directory.
sed "s|/var/lib/catalyst-deploy|$work/state|g" "$script_src" > "$work/script"

cat > "$work/bin/sleep" <<'EOF'
#!/bin/sh
exit 0
EOF

# Fake curl: logs argv (one arg per line) and stdin, answers per URL from the case's variables.
# FAKE_DEPLOY_CODE: HTTP code of POST /deploy. FAKE_STATUSES: space-separated statuses, one per poll
# (the last one repeats). FAKE_STATUS_CODE: HTTP code of GET /deployments.
cat > "$work/bin/curl" <<'EOF'
#!/bin/sh
printf '%s\n' "$@" >> "$FAKE_LOG/argv"
cat > "$FAKE_LOG/stdin.last"
cat "$FAKE_LOG/stdin.last" >> "$FAKE_LOG/stdin"
for arg in "$@"; do url=$arg; done
case "$url" in
  *"/deploy?uuid="*)
    printf '{"deployments":[{"deployment_uuid":"dep-1"}]}\n%s' "${FAKE_DEPLOY_CODE:-200}"
    ;;
  *"/deployments/dep-1")
    n=$(cat "$FAKE_LOG/polls" 2>/dev/null || echo 0)
    n=$((n + 1))
    echo "$n" > "$FAKE_LOG/polls"
    st=$(echo "$FAKE_STATUSES" | cut -d' ' -f"$n")
    [ -n "$st" ] || st=$(echo "$FAKE_STATUSES" | awk '{print $NF}')
    printf '{"status":"%s","logs":"SENSITIVE-LOG-BODY"}\n%s' "$st" "${FAKE_STATUS_CODE:-200}"
    ;;
  *) printf 'unexpected url\n404' ;;
esac
EOF
chmod +x "$work/bin/sleep" "$work/bin/curl"

failures=0
log="$work/log"

# run_case <name> <expected exit> <env name> <original command> [VAR=value ...]
run_case() {
  name=$1 expected=$2 envname=$3 original=$4
  shift 4
  rm -rf "$log" && mkdir -p "$log"
  : > "$log/out"
  (
    for assignment in "$@"; do export "${assignment?}"; done
    FAKE_LOG="$log" PATH="$work/bin:$PATH" SSH_ORIGINAL_COMMAND="$original" \
      sh "$work/script" "$envname" > "$log/out" 2> "$log/err"
  )
  code=$?
  if [ "$code" != "$expected" ]; then
    echo "FAIL $name: exit $code, expected $expected"
    failures=$((failures + 1))
    return 1
  fi
  echo "ok   $name"
}

expect() { # <description> <condition command...>
  desc=$1
  shift
  if ! "$@"; then
    echo "FAIL $desc"
    failures=$((failures + 1))
  fi
}

no_curl_call() { [ ! -e "$log/argv" ]; }
has_line() { grep -qxF -- "$1" "$log/argv"; }
no_token_in() { ! grep -qF -- "$TOKEN" "$1" 2> /dev/null; }
# A distinctive string of the polled response body (see the fake curl), printed nowhere.
no_body_in() { ! grep -qF -- "SENSITIVE-LOG-BODY" "$log/out" "$log/err"; }

run_case "unknown word exits 2" 2 alpha.prod "backend; id" && expect "unknown word: no curl call" no_curl_call
run_case "extra word exits 2" 2 alpha.prod "backend extra" && expect "extra word: no curl call" no_curl_call
run_case "empty command exits 2" 2 alpha.prod "" && expect "empty command: no curl call" no_curl_call
run_case "scp request exits 2" 2 alpha.prod "scp -t /tmp" && expect "scp: no curl call" no_curl_call
run_case "invalid identity exits 2" 2 'alpha.Prod;x' backend && expect "invalid environment: no curl call" no_curl_call
run_case "leading digit environment exits 2" 2 alpha.1prod backend && expect "digit environment: no curl call" no_curl_call
run_case "leading digit project exits 2" 2 1alpha.prod backend && expect "digit project: no curl call" no_curl_call
run_case "environment-only identity exits 2" 2 prod backend && expect "environment-only: no curl call" no_curl_call
run_case "three-part identity exits 2" 2 alpha.prod.extra backend && expect "three-part: no curl call" no_curl_call
run_case "empty project exits 2" 2 .prod backend && expect "empty project: no curl call" no_curl_call
run_case "empty environment part exits 2" 2 alpha. backend && expect "empty environment part: no curl call" no_curl_call
run_case "empty identity exits 2" 2 '' backend && expect "empty environment: no curl call" no_curl_call

run_case "backend finished exits 0" 0 alpha.prod backend FAKE_STATUSES="queued in_progress finished" &&
  {
    expect "backend posts to /deploy with its uuid and force" has_line "http://localhost:8000/api/v1/deploy?uuid=backenduuid1&force=true"
    expect "backend polls the deployment" has_line "http://localhost:8000/api/v1/deployments/dep-1"
    expect "token is in curl stdin" grep -qF -- "Authorization: Bearer $TOKEN" "$log/stdin"
    expect "token is not in curl argv" no_token_in "$log/argv"
    expect "token is not printed" no_token_in "$log/out"
    expect "response body is not printed" no_body_in
    expect "polled three times" test "$(cat "$log/polls")" = 3
  }

run_case "frontend uses the frontend uuid" 0 alpha.prod frontend FAKE_STATUSES="finished" &&
  expect "frontend posts its own uuid" has_line "http://localhost:8000/api/v1/deploy?uuid=frontenduuid2&force=true"

run_case "second project deploys its own uuid with its own token" 0 beta.prod backend FAKE_STATUSES="finished" &&
  {
    expect "beta posts its own backend uuid" has_line "http://localhost:8000/api/v1/deploy?uuid=betabackend7&force=true"
    expect "beta never touches alpha's uuid" test -z "$(grep -F backenduuid1 "$log/argv")"
    expect "beta uses its own token" grep -qF -- "Authorization: Bearer $BETA_TOKEN" "$log/stdin"
    expect "beta does not use alpha's token" no_token_in "$log/stdin"
  }

run_case "failed status exits 1" 1 alpha.prod backend FAKE_STATUSES="in_progress failed"
run_case "cancelled status exits 1" 1 alpha.prod backend FAKE_STATUSES="cancelled-by-user"
run_case "timeout exits 1" 1 alpha.prod backend FAKE_STATUSES="in_progress" &&
  expect "timeout is reported" grep -q timeout "$log/err"
run_case "HTTP error on deploy exits 1" 1 alpha.prod backend FAKE_DEPLOY_CODE=500 FAKE_STATUSES="finished" &&
  expect "no poll after a failed request" test ! -e "$log/polls"
run_case "HTTP error on poll exits 1" 1 alpha.prod backend FAKE_STATUS_CODE=401 FAKE_STATUSES="finished"
run_case "missing app file exits 1" 1 alpha.staging backend FAKE_STATUSES="finished" &&
  expect "missing app file: no curl call" no_curl_call
run_case "response body never reaches output" 1 alpha.prod backend FAKE_STATUSES="failed" &&
  expect "log body not printed" no_body_in

if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed"
  exit 1
fi

echo "all checks passed"
