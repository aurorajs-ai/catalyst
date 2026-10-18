#!/bin/sh
# shellcheck disable=SC1091,SC2012 # the case env is sourced at run time; ls output is plain names
# Runs roles/backup/files/catalyst-backup against fakes on the PATH: rclone (a destination tree in a
# temp directory), docker, curl, flock, date, od and sleep. The script's server paths are pointed at
# temp directories. Real python3, sed, awk and mktemp.
# Exit code 0 when every case passes. Usage: sh catalyst-backup.test.sh
set -u

here=$(cd "$(dirname "$0")" && pwd)
script_src="$here/../files/catalyst-backup"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

etc="$work/etc"
var="$work/var"
lockdir="$work/lock"
dest="$work/dest"
log="$work/log"
mkdir -p "$work/bin"

# The script keeps its state in fixed server paths; point the copy under test at the temp directories.
sed -e "s|/etc/catalyst/backup|$etc|g" -e "s|/var/lib/catalyst-backup|$var|g" -e "s|/run/lock|$lockdir|g" \
  "$script_src" > "$work/script"

HELPER_IMAGE='debian:trixie-20261005-slim@sha256:a29215f6a35e51e22adffa17f89e9d2ef06214e64a2bad10d765c46aea49f11f'
NOW=20261017T030005Z
DEFAULT_OD='250 255 0 1 2 3 4 5 6 7 8 9 253 10 20 30'
ID=23456789ab
FOLDER="alpha/prod/$NOW-$ID"
SECRET_PW='pw-SECRET-1234'
TOKEN='42|AbCdEf0123456789AbCdEf0123456789AbCdEf0123456789'

# ---- fakes -----------------------------------------------------------------------------------

# rclone: argv (one call per line) and stdin are logged. A remote `name:path` maps to $FAKE_DEST/path.
# FAKE_HASHES: hashes the base backend reports. FAKE_FAIL: the subcommand that fails (copy leaves a
# partial folder). FAKE_HOSTKEY=1: every remote command fails like a changed SFTP host key.
# FAKE_CRYPT=1: the crypt remote `catalyst-alpha:` lists and deletes only folders that hold .bin files.
# A missing file reads as exit 0 with empty output (object stores) or, with FAKE_CAT_EXIT3=1, as exit 3.
cat > "$work/bin/rclone" <<'EOF'
#!/bin/sh
printf '%s\n' "$*" >> "$FAKE_LOG/rclone.argv"
cmd=$1
shift
if [ "$cmd" = obscure ]; then
  IFS= read -r value
  printf '%s\n' "$value" >> "$FAKE_LOG/obscure.stdin"
  printf 'OBSCURED(%s)\n' "$value"
  exit 0
fi
if [ "${FAKE_HOSTKEY:-}" = 1 ]; then
  echo 'CRITICAL: Failed to create file system: NewFs: couldn'"'"'t connect SSH: ssh: handshake failed: knownhosts: key mismatch' >&2
  exit 1
fi
[ "${FAKE_FAIL:-}" = "$cmd" ] && [ "$cmd" != copy ] && {
  echo "fake rclone: $cmd fails" >&2
  exit 1
}
# Positional arguments: everything that is not a flag or the value of --config.
args=''
download=0
while [ $# -gt 0 ]; do
  case "$1" in
    --config) shift ;;
    --download) download=1 ;;
    --*) ;;
    *) args="$args
$1" ;;
  esac
  shift
done
first=$(printf '%s\n' "$args" | sed -n 2p)
second=$(printf '%s\n' "$args" | sed -n 3p)
path_of() {
  case "$1" in
    catalyst-*-base:bkt/*) printf '%s/%s' "$FAKE_DEST" "${1#*:bkt/}" ;;
    catalyst-*:*) printf '%s/%s' "$FAKE_DEST" "${1#*:}" ;;
    *) printf '%s' "$1" ;;
  esac
}
case "$cmd" in
  backend)
    if [ -n "${FAKE_HASHES:-}" ]; then
      printf '{"Name":"fake","Hashes":["%s"]}\n' "$FAKE_HASHES"
    else
      printf '{"Name":"fake","Hashes":[]}\n'
    fi
    ;;
  copy)
    [ "${FAKE_SLOW_UPLOAD:-}" = 1 ] && /bin/sleep 1
    src=$(path_of "$first")
    dst=$(path_of "$second")
    mkdir -p "$dst"
    case "$first" in catalyst-*:*) echo download >> "$FAKE_LOG/calls" ;; esac
    if [ "${FAKE_FAIL:-}" = copy ]; then
      for f in "$src"/*; do cp "$f" "$dst/" && break; done
      echo 'fake rclone: copy fails midway' >&2
      exit 1
    fi
    [ "${FAKE_FAIL:-}" = download ] && {
      echo 'fake rclone: download fails' >&2
      exit 1
    }
    cp -R "$src"/. "$dst"/
    ;;
  copyto)
    dst=$(path_of "$second")
    mkdir -p "$(dirname "$dst")"
    cp "$first" "$dst"
    ;;
  check | cryptcheck)
    if [ "$cmd" = cryptcheck ] && [ -z "${FAKE_HASHES:-}" ]; then
      echo 'Failed to cryptcheck: base does not support any hashes' >&2
      exit 1
    fi
    if [ "$cmd" = check ] && [ "$download" = 0 ] && [ -z "${FAKE_HASHES:-}" ]; then
      echo 'ERROR : no usable hash - not using a hash for checks' >&2
    fi
    echo "$cmd $download" >> "$FAKE_LOG/verify"
    echo verify >> "$FAKE_LOG/calls"
    src=$(path_of "$first")
    dst=$(path_of "$second")
    for f in "$src"/*; do
      cmp -s "$f" "$dst/$(basename "$f")" || {
        echo "fake rclone: $(basename "$f") differs" >&2
        exit 1
      }
    done
    ;;
  lsf)
    # SFTP and FTPS: listing a folder that does not exist yet exits 3 and prints ERROR lines (M10).
    [ "${FAKE_LSF_MISSING:-}" = 1 ] && {
      echo 'ERROR : error listing: directory not found' >&2
      exit 3
    }
    dir=$(path_of "$first")
    for d in "$dir"/*/; do
      [ -d "$d" ] || continue
      case "$first" in
        catalyst-alpha:*)
          [ "${FAKE_CRYPT:-}" = 1 ] && ! ls "$d"*.bin > /dev/null 2>&1 && continue
          ;;
      esac
      printf '%s/\n' "$(basename "$d")"
    done
    exit 0
    ;;
  cat)
    # Measured on MinIO and fake-gcs: a missing file is exit 0 and EMPTY output, not an error.
    case "$first" in *"${FAKE_CAT_EMPTY:-@none@}"*) exit 0 ;; esac
    file=$(path_of "$first")
    [ -f "$file" ] || {
      [ "${FAKE_CAT_EXIT3:-}" = 1 ] && {
        echo 'ERROR : error listing: directory not found' >&2
        exit 3
      }
      exit 0
    }
    cat "$file"
    ;;
  delete)
    # rclone logs to stderr. Written by a child (cat), a closed pipe ends it with SIGPIPE (141) unless
    # the caller ignores the signal; like rclone, the fake then dies before it deletes anything.
    if [ "${FAKE_CHATTY:-}" = 1 ]; then
      echo 'NOTICE: deleting' | cat >&2
      [ $? = 141 ] && exit 141
    fi
    case "$first" in
      catalyst-alpha:*) [ "${FAKE_CRYPT:-}" = 1 ] && {
        rm -f "$(path_of "$first")"/*.bin
        exit 0
      } ;;
    esac
    rm -f "$(path_of "$first")"/*
    ;;
  rmdirs)
    rmdir "$(path_of "$first")"
    ;;
  *)
    echo "fake rclone: unexpected $cmd" >&2
    exit 99
    ;;
esac
EOF

# docker: `exec ... pg_dump` writes a fake dump; `run ... tar -czf -` writes a fake archive and exits
# with FAKE_TAR_EXIT (only for volumes matching FAKE_TAR_ONLY); `run ... sh -c` is the extraction.
cat > "$work/bin/docker" <<'EOF'
#!/bin/sh
printf '%s\n' "$*" >> "$FAKE_LOG/docker.argv"
case "$1" in
  exec)
    [ "${FAKE_PGDUMP_FAIL:-}" = 1 ] && {
      echo 'pg_dump: error: connection failed' >&2
      exit 1
    }
    [ "${FAKE_SLOW_DUMP:-}" = 1 ] && /bin/sleep 1
    printf 'DUMP:%s' "$*"
    ;;
  run)
    vol=''
    prev=''
    for a in "$@"; do
      [ "$prev" = -v ] && vol=${a%%:*}
      prev=$a
    done
    case "$*" in
      *'sh -c'*)
        echo extract >> "$FAKE_LOG/calls"
        cat > "$FAKE_LOG/extracted.$vol"
        # The client went away: the signal reaches the script while this step runs.
        [ "${FAKE_SIGNAL_AT:-}" = extract ] && kill -"$FAKE_SIGNAL" "$PPID"
        exit "${FAKE_EXTRACT_EXIT:-0}"
        ;;
      *)
        [ "${FAKE_SIGNAL_AT:-}" = tar ] && kill -"$FAKE_SIGNAL" "$PPID"
        printf 'TAR:%s' "$vol"
        case "$vol" in
          *"${FAKE_TAR_ONLY:-}"*) rc=${FAKE_TAR_EXIT:-0} ;;
          *) rc=0 ;;
        esac
        [ "$rc" = 1 ] && echo 'tar: ./live: file changed as we read it' >&2
        [ "$rc" -ge 2 ] && echo 'tar: Cannot open: Permission denied' >&2
        exit "$rc"
        ;;
    esac
    ;;
  *) exit 99 ;;
esac
EOF

# curl: the restore API with the measured M1/M2 shapes. The config arrives on stdin; the call kind is
# appended to $FAKE_LOG/calls. Statuses come from space-separated lists, one per poll (the last repeats).
cat > "$work/bin/curl" <<'EOF'
#!/bin/sh
printf '%s\n' "$@" >> "$FAKE_LOG/curl.argv"
cat > "$FAKE_LOG/curl.stdin.last"
cat "$FAKE_LOG/curl.stdin.last" >> "$FAKE_LOG/curl.stdin"
for arg in "$@"; do url=$arg; done
if grep -q 'request = "POST"' "$FAKE_LOG/curl.stdin.last"; then method=POST; else method=GET; fi
nth() { # <counter name> <list> -> the next element of the list
  n=$(cat "$FAKE_LOG/n.$1" 2> /dev/null || echo 0)
  n=$((n + 1))
  echo "$n" > "$FAKE_LOG/n.$1"
  v=$(echo "$2" | cut -d' ' -f"$n")
  [ -n "$v" ] || v=$(echo "$2" | awk '{print $NF}')
  printf '%s' "$v"
}
reply() { printf '%s\n%s' "$1" "$2"; }
case "$method $url" in
  "POST "*"/applications/"*"/stop")
    echo stop >> "$FAKE_LOG/calls"
    [ "${FAKE_SLOW_STOP:-}" = 1 ] && /bin/sleep 1
    reply '{"message":"Application stopping request queued."}' "${FAKE_STOP_CODE:-200}"
    ;;
  "POST "*"/applications/"*"/start")
    echo start >> "$FAKE_LOG/calls"
    reply '{"message":"Deployment request queued.","deployment_uuid":"dep-9"}' "${FAKE_START_CODE:-200}"
    ;;
  "GET "*"/applications/"*)
    echo poll-app >> "$FAKE_LOG/calls"
    reply "{\"uuid\":\"x\",\"status\":\"$(nth app "${FAKE_APP_STATUSES:-exited:unhealthy}")\"}" 200
    ;;
  "POST "*"/databases/"*"/imports")
    echo import >> "$FAKE_LOG/calls"
    reply '{"id":4,"status":"queued","message":"Database import queued."}' "${FAKE_IMPORT_CODE:-202}"
    ;;
  "GET "*"/databases/"*"/imports/4")
    echo poll-import >> "$FAKE_LOG/calls"
    reply "{\"id\":4,\"status\":\"$(nth import "${FAKE_IMPORT_STATUSES:-queued finished}")\",\"output\":null}" 200
    ;;
  "GET "*"/deployments/dep-9")
    echo poll-deploy >> "$FAKE_LOG/calls"
    reply "{\"status\":\"$(nth deploy "${FAKE_DEPLOY_STATUSES:-in_progress finished}")\",\"logs\":\"SENSITIVE-LOG-BODY\"}" 200
    ;;
  *) reply 'unexpected' 404 ;;
esac
EOF

cat > "$work/bin/flock" <<'EOF'
#!/bin/sh
printf '%s\n' "$*" >> "$FAKE_LOG/flock.argv"
[ "${FAKE_FLOCK_BUSY:-}" = 1 ] && exit 75
exit 0
EOF

cat > "$work/bin/date" <<'EOF'
#!/bin/sh
case "$*" in
  '-u +%Y%m%dT%H%M%SZ') echo "$FAKE_NOW" ;;
  *) exec /bin/date "$@" ;;
esac
EOF

# od: each call prints the next 16 numbers of FAKE_OD (wrapping), like `od -An -tu1 -N 16`.
cat > "$work/bin/od" <<'EOF'
#!/bin/sh
n=$(cat "$FAKE_LOG/n.od" 2> /dev/null || echo 0)
echo $((n + 1)) > "$FAKE_LOG/n.od"
total=$(echo "$FAKE_OD" | wc -w | tr -d ' ')
i=0
out=''
while [ "$i" -lt 16 ]; do
  idx=$(((n * 16 + i) % total + 1))
  out="$out $(echo "$FAKE_OD" | cut -d' ' -f"$idx")"
  i=$((i + 1))
done
echo "$out"
EOF

cat > "$work/bin/sleep" <<'EOF'
#!/bin/sh
exit 0
EOF
chmod +x "$work/bin"/*

# ---- helpers ---------------------------------------------------------------------------------

failures=0

settings() { # <contents> <retention days>
  {
    printf 'CONTENTS=%s\nBACKEND_UUID=u1\n' "$1"
    [ "$1" = db+files ] && printf 'POSTGRES_UUID=pg9\nPOSTGRES_DB=prod_db\nPOSTGRES_USER=prod_user\n'
    printf 'RETENTION_DAYS=%s\nVOLUMES=u1-uploads-public:uploads-public u1-uploads-private:uploads-private\n' "$2"
  } > "$etc/alpha.prod.conf"
}

# The project's rclone configuration: the base remote and the used remote, an alias or a crypt over
# `bkt` (the bucket) of the base remote, as the CLI renders it.
destination() { # <alias|crypt>
  {
    printf '[catalyst-alpha-base]\ntype = s3\n\n[catalyst-alpha]\ntype = %s\nremote = catalyst-alpha-base:bkt\n' "$1"
    [ "$1" = crypt ] && printf 'password = OBSCURED(enc-pw)\nfilename_encryption = off\ndirectory_name_encryption = false\n'
    return 0
  } > "$etc/alpha.rclone.conf"
}

# A fresh server, destination and log; the project's rclone configuration and alpha.prod's settings exist.
new_case() {
  rm -rf "$etc" "$var" "$lockdir" "$dest" "$log"
  mkdir -p "$etc" "$var" "$lockdir" "$dest" "$log"
  : > "$work/case.env"
  : > "$work/case.stdin"
  destination alias
  settings db+files 30
  setenv FAKE_NOW "$NOW"
  setenv FAKE_OD "$DEFAULT_OD"
  setenv FAKE_HASHES md5
}

setenv() { printf "export %s='%s'\n" "$1" "$2" >> "$work/case.env"; }
put_stdin() { printf '%s' "$1" > "$work/case.stdin"; }

# run_case <name> <expected exit> <args...>
run_case() {
  name=$1 expected=$2
  shift 2
  (
    . "$work/case.env"
    FAKE_LOG="$log" FAKE_DEST="$dest" PATH="$work/bin:$PATH" \
      "${TEST_SH:-sh}" "$work/script" "$@" < "$work/case.stdin" > "$log/out" 2> "$log/err"
  )
  code=$?
  if [ "$code" != "$expected" ]; then
    echo "FAIL $name: exit $code, expected $expected"
    sed 's/^/   | /' "$log/out" "$log/err" | head -20
    failures=$((failures + 1))
    return 1
  fi
  echo "ok   $name"
}

# Like run_case, but stdout and stderr are one pipe whose reader exits after <lines> lines, as when an
# SSH client goes away: the next write raises SIGPIPE in the script. The exit code is in $log/code.
run_piped() { # <lines the reader takes> <args...>
  lines=$1
  shift
  (
    . "$work/case.env"
    export FAKE_LOG="$log" FAKE_DEST="$dest" PATH="$work/bin:$PATH"
    { "${TEST_SH:-sh}" "$work/script" "$@" < "$work/case.stdin"; echo $? > "$log/code"; } 2>&1 | head -n "$lines" > /dev/null
  )
  # The reader is gone: let the script finish its cleanup.
  /bin/sleep 2
}

expect() { # <description> <condition command...>
  desc=$1
  shift
  if ! "$@"; then
    echo "FAIL $desc"
    failures=$((failures + 1))
  fi
}

calls() { cat "$log/rclone.argv" 2> /dev/null; }
has_rclone() { calls | grep -qE -- "$1"; }
no_rclone() { ! calls | grep -qE -- "$1"; }
dockerlog() { cat "$log/docker.argv" 2> /dev/null; }
no_file() { [ ! -e "$1" ]; }
is_file() { [ -f "$1" ]; }
no_error_line() { ! cat "$log/out" "$log/err" | grep -q 'ERROR'; }
no_temp() { [ ! -e "$var/alpha.prod/work" ] && [ ! -e "$var/alpha.prod/restore" ]; }
folder_gone() { [ ! -e "$dest/$1" ]; }
file_has() { grep -qF -- "$2" "$1"; }
file_lacks() { ! grep -qF -- "$2" "$1" 2> /dev/null; }
err_has() { grep -qF -- "$1" "$log/err"; }
last_err_line() { grep -v '^$' "$log/err" | tail -n 1; }
no_secret_in_argv() { # secrets never reach an argument list of any fake
  for f in rclone.argv docker.argv curl.argv; do
    ! grep -qF -- "$SECRET_PW" "$log/$f" 2> /dev/null || return 1
    ! grep -qF -- "$TOKEN" "$log/$f" 2> /dev/null || return 1
  done
}
mode_of() { ls -l "$1" | cut -c1-10; }
seed_copy() { # <folder under dest> <contents>: a complete copy with a manifest
  mkdir -p "$dest/$1"
  printf 'x' > "$dest/$1/database.dmp"
  printf 'contents %s\n1 database.dmp\n' "$2" > "$dest/$1/manifest"
}

# ---- usage and configuration -----------------------------------------------------------------

new_case
run_case "unknown subcommand exits 2" 2 purge alpha.prod
run_case "no subcommand exits 2" 2
new_case
for bad in 'alpha.prod;id' 'Alpha.prod' 'alpha' 'alpha.prod.x' '.prod' 'alpha.' '1alpha.prod' ''; do
  run_case "invalid identity '$bad' exits 2" 2 run "$bad"
done
expect "invalid identity: no rclone or docker call" no_file "$log/rclone.argv"
run_case "run with a copy id exits 2" 2 run alpha.prod "$ID"
run_case "restore without an id exits 2" 2 restore alpha.prod
for bad in 'abcdefghj' 'abcdefghjk1' 'ABCDEFGHJK' 'abcdefghj0' 'abcdefghjo' 'abcdefghjl' 'abcdefghji' 'abcdefghj-'; do
  run_case "restore with the invalid id '$bad' exits 2" 2 restore alpha.prod "$bad"
done
run_case "configure-destination takes a project, not an identity" 2 configure-destination alpha.prod
run_case "configure-environment takes an identity, not a project" 2 configure-environment alpha

rm -rf "$etc/alpha.prod.conf"
run_case "run without settings exits 3" 3 run alpha.prod
run_case "list without settings exits 3" 3 list alpha.prod
new_case
rm -f "$etc/alpha.rclone.conf"
run_case "run without the destination configuration exits 3" 3 run alpha.prod
expect "not configured: no docker call" no_file "$log/docker.argv"
new_case
printf '[catalyst-alpha-base]\ntype = s3\n' > "$etc/alpha.rclone.conf"
run_case "run with no used remote in the destination configuration exits 3" 3 run alpha.prod &&
  expect "nothing was contacted" no_file "$log/rclone.argv"
new_case
printf '[catalyst-alpha-base]\ntype = s3\n\n[catalyst-alpha]\ntype = union\nremote = catalyst-alpha-base:bkt\n' > "$etc/alpha.rclone.conf"
run_case "run with a used remote that is neither an alias nor a crypt exits 3" 3 run alpha.prod

new_case
put_stdin '[catalyst-alpha-base]
type = ftp
pass = '"$SECRET_PW"'

[catalyst-alpha]
type = crypt
password = enc-pw
'
rm -f "$etc/alpha.rclone.conf"
run_case "configure-destination writes the configuration" 0 configure-destination alpha &&
  {
    expect "prints WRITTEN" file_has "$log/out" WRITTEN
    expect "pass goes through obscure stdin" file_has "$log/obscure.stdin" "$SECRET_PW"
    expect "password goes through obscure stdin" file_has "$log/obscure.stdin" enc-pw
    expect "obscured pass is written" file_has "$etc/alpha.rclone.conf" "pass = OBSCURED($SECRET_PW)"
    expect "obscured password is written" file_has "$etc/alpha.rclone.conf" 'password = OBSCURED(enc-pw)'
    expect "the clear secret is not in the file" file_lacks "$etc/alpha.rclone.conf" "pass = $SECRET_PW"
    expect "other lines are kept" file_has "$etc/alpha.rclone.conf" 'type = crypt'
    expect "the file is 0600" test "$(mode_of "$etc/alpha.rclone.conf")" = '-rw-------'
    expect "the input hash is the first line" test "$(head -n 1 "$etc/alpha.rclone.conf" | cut -c1-24)" = '# catalyst-input-sha256:'
    expect "no secret in any argv" no_secret_in_argv
    expect "no temp file is left" test "$(ls -A "$etc" | wc -l | tr -d ' ')" = 2
  }
cp "$etc/alpha.rclone.conf" "$work/first.conf"
rm -f "$log/obscure.stdin"
run_case "configure-destination with the same input is UNCHANGED" 0 configure-destination alpha &&
  {
    expect "prints UNCHANGED" file_has "$log/out" UNCHANGED
    expect "the file is untouched" cmp -s "$work/first.conf" "$etc/alpha.rclone.conf"
    expect "obscure is not called again" no_file "$log/obscure.stdin"
  }
put_stdin '[catalyst-alpha-base]
type = ftp
pass = other-pw
'
run_case "configure-destination with a changed input is WRITTEN again" 0 configure-destination alpha &&
  expect "the new value is written" file_has "$etc/alpha.rclone.conf" 'pass = OBSCURED(other-pw)'

new_case
rm -f "$etc/alpha.prod.conf"
put_stdin 'CONTENTS=files
BACKEND_UUID=u1
RETENTION_DAYS=7
VOLUMES=u1-uploads-public:uploads-public
'
run_case "configure-environment writes the settings" 0 configure-environment alpha.prod &&
  {
    expect "prints WRITTEN" file_has "$log/out" WRITTEN
    expect "the settings are verbatim" file_has "$etc/alpha.prod.conf" 'RETENTION_DAYS=7'
    expect "the file is 0600" test "$(mode_of "$etc/alpha.prod.conf")" = '-rw-------'
    expect "obscure is not used for settings" no_file "$log/obscure.stdin"
  }
run_case "configure-environment again is UNCHANGED" 0 configure-environment alpha.prod &&
  expect "prints UNCHANGED" file_has "$log/out" UNCHANGED
put_stdin ''
run_case "configure-environment with empty stdin fails" 1 configure-environment alpha.prod

# ---- last ------------------------------------------------------------------------------------

new_case
run_case "last without a success prints never" 0 last alpha.prod &&
  {
    expect "prints never" test "$(cat "$log/out")" = never
    expect "never contacts the destination" no_file "$log/rclone.argv"
  }
mkdir -p "$var/alpha.prod"
printf '20261017T030112Z %s\n' "$ID" > "$var/alpha.prod/last-success"
run_case "last prints the recorded line" 0 last alpha.prod &&
  expect "the line" test "$(cat "$log/out")" = "20261017T030112Z $ID"

# ---- run: layout, id, verification, retention ------------------------------------------------

new_case
mkdir -p "$var/alpha.prod/work"
printf 'stale' > "$var/alpha.prod/work/stale-from-a-killed-run"
run_case "run with a database succeeds" 0 run alpha.prod &&
  {
    expect "prints the copy id marker" file_has "$log/out" "COPY=$ID"
    expect "database dump is in the copy" is_file "$dest/$FOLDER/database.dmp"
    expect "one archive per volume" is_file "$dest/$FOLDER/uploads-public.tar.gz"
    expect "second archive" is_file "$dest/$FOLDER/uploads-private.tar.gz"
    expect "the manifest is in the copy" is_file "$dest/$FOLDER/manifest"
    expect "the manifest starts with the contents" test "$(head -n 1 "$dest/$FOLDER/manifest")" = 'contents db+files'
    expect "the manifest lists the sizes" file_has "$dest/$FOLDER/manifest" "$(printf 'DUMP:exec pg9 pg_dump --format=custom --username=prod_user prod_db' | wc -c | tr -d ' ') database.dmp"
    expect "a stale file of a killed run is not uploaded" no_file "$dest/$FOLDER/stale-from-a-killed-run"
    expect "the id uses the alphabet and drops bytes >= 248" test -d "$dest/alpha/prod/$NOW-$ID"
    expect "the temp directory is gone" no_temp
    expect "last-success is recorded" test "$(cat "$var/alpha.prod/last-success")" = "$NOW $ID"
    expect "pg_dump runs in the postgres container as the declared user" file_has "$log/docker.argv" 'exec pg9 pg_dump --format=custom --username=prod_user prod_db'
    expect "volumes are read-only with the pinned helper" file_has "$log/docker.argv" "run --rm --pull=missing -v u1-uploads-public:/v:ro $HELPER_IMAGE tar -C /v -czf - ."
    expect "the copy uses the project config" has_rclone "^copy $work/var/alpha.prod/work/ catalyst-alpha:$FOLDER/ --config $etc/alpha.rclone.conf$"
    expect "the manifest is uploaded last" test "$(calls | grep -E '^(copy|copyto|check) ' | tail -n 1 | cut -d' ' -f1)" = copyto
    expect "a hash destination is checked by hash" test "$(cat "$log/verify")" = 'check 0'
    expect "no purge" no_rclone 'purge'
    expect "no size-only" no_rclone 'size-only'
    expect "no ERROR line on a good run" no_error_line
    expect "no secret in any argv" no_secret_in_argv
    expect "retention listed the identity folders through the base remote" has_rclone '^lsf --dirs-only catalyst-alpha-base:bkt/alpha/prod/ '
  }

new_case
setenv FAKE_OD '247 247 247 247 247 247 247 247 247 247 247 247 247 247 247 247'
run_case "bytes below 248 map modulo 31" 0 run alpha.prod &&
  expect "247 mod 31 is the last symbol" test -d "$dest/alpha/prod/$NOW-zzzzzzzzzz"
new_case
setenv FAKE_OD '248 248 248 247 31 62 93 124 155 186 217 0 1 2 3 4'
run_case "bytes of 248 and more are discarded" 0 run alpha.prod &&
  expect "rejection sampling" test -d "$dest/alpha/prod/$NOW-z222222223"
new_case
setenv FAKE_OD '255 255 255 255 255 255 255 255 255 255 255 255 255 255 0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15'
run_case "the loop reads again until ten symbols" 0 run alpha.prod &&
  expect "ids come from a second read" test -d "$dest/alpha/prod/$NOW-2345678"*

new_case
settings files 30
run_case "run with CONTENTS=files has no database" 0 run alpha.prod &&
  {
    expect "no docker exec" test -z "$(dockerlog | grep '^exec ')"
    expect "no dump in the copy" no_file "$dest/$FOLDER/database.dmp"
    expect "the manifest records files" test "$(head -n 1 "$dest/$FOLDER/manifest")" = 'contents files'
    expect "the volumes are archived" is_file "$dest/$FOLDER/uploads-public.tar.gz"
  }

new_case
setenv FAKE_HASHES ''
run_case "a hash-less destination is verified by download, with no ERROR" 0 run alpha.prod &&
  {
    expect "check --download" test "$(cat "$log/verify")" = 'check 1'
    expect "--download is in argv" has_rclone '^check --one-way --download '
    expect "no ERROR line" no_error_line
  }

new_case
settings db+files 30
destination crypt
setenv FAKE_HASHES md5
run_case "encrypted with a base hash uses cryptcheck" 0 run alpha.prod &&
  {
    expect "cryptcheck" test "$(cat "$log/verify")" = 'cryptcheck 0'
    expect "cryptcheck --one-way" has_rclone '^cryptcheck --one-way '
    expect "features come from the base remote" has_rclone '^backend features catalyst-alpha-base: '
  }
new_case
settings db+files 30
destination crypt
setenv FAKE_HASHES ''
run_case "encrypted without a base hash uses check --download" 0 run alpha.prod &&
  {
    expect "check --download on the crypt remote" test "$(cat "$log/verify")" = 'check 1'
    expect "never cryptcheck" no_rclone '^cryptcheck'
    expect "no ERROR line" no_error_line
  }

new_case
setenv FAKE_TAR_EXIT 1
run_case "tar exit 1 succeeds with a warning line" 0 run alpha.prod &&
  {
    expect "a warning is printed" file_has "$log/out" 'warning'
    expect "the copy is complete" is_file "$dest/$FOLDER/manifest"
    expect "the warning is not an ERROR" no_error_line
  }
new_case
setenv FAKE_TAR_EXIT 2
run_case "tar exit 2 fails the run" 1 run alpha.prod &&
  {
    expect "the failure names the archive" err_has 'archive'
    expect "no manifest" no_file "$dest/$FOLDER/manifest"
    expect "temp removed" no_temp
    expect "last-success untouched" no_file "$var/alpha.prod/last-success"
    expect "the destination was not contacted for a write or delete" no_rclone '^(copy|copyto|delete|rmdirs) '
  }

new_case
setenv FAKE_PGDUMP_FAIL 1
run_case "a dump failure fails the run before the destination" 1 run alpha.prod &&
  {
    expect "the failure names the dump" err_has 'database dump'
    expect "no archive was started" test -z "$(dockerlog | grep '^run ')"
    expect "no rclone call at all" no_file "$log/rclone.argv"
    expect "temp removed" no_temp
  }

new_case
setenv FAKE_FAIL copy
run_case "an upload failure removes exactly the new folder" 1 run alpha.prod &&
  {
    expect "the failure names the upload" err_has 'upload'
    expect "the last stderr line, which the CLI reports, names the failed step" test "$(last_err_line)" = 'catalyst-backup: upload failed'
    expect "the new folder is deleted" has_rclone "^delete catalyst-alpha:$FOLDER/ "
    expect "and its empty directory" has_rclone "^rmdirs catalyst-alpha:$FOLDER/ "
    expect "the folder is gone" folder_gone "$FOLDER"
    expect "no purge" no_rclone 'purge'
    expect "temp removed" no_temp
    expect "no manifest was written" no_rclone '^copyto'
  }
new_case
setenv FAKE_FAIL check
run_case "a verification failure removes the new folder" 1 run alpha.prod &&
  {
    expect "the failure names the verification" err_has 'verification'
    expect "the last stderr line names the failed step" test "$(last_err_line)" = 'catalyst-backup: verification failed'
    expect "the folder is gone" folder_gone "$FOLDER"
    expect "no manifest uploaded" no_rclone '^copyto'
    expect "temp removed" no_temp
  }
new_case
setenv FAKE_FAIL copyto
run_case "a manifest upload failure removes the new folder" 1 run alpha.prod &&
  expect "the folder is gone" folder_gone "$FOLDER"

new_case
settings db+files 30
setenv FAKE_HOSTKEY 1
mkdir -p "$var/alpha.prod"
printf '20261016T030000Z previouss\n' > "$var/alpha.prod/last-success"
run_case "a host key failure fails the run before uploading anything" 1 run alpha.prod &&
  {
    expect "the failure is on stderr" err_has 'upload'
    expect "rclone's own error is shown" err_has 'knownhosts: key mismatch'
    expect "the last stderr line names the failed step, not the cleanup's rclone error" test "$(last_err_line)" = 'catalyst-backup: upload failed'
    expect "nothing was uploaded" test -z "$(ls -A "$dest")"
    expect "temp removed" no_temp
    expect "last-success unchanged" test "$(cat "$var/alpha.prod/last-success")" = '20261016T030000Z previouss'
    expect "no secret in any argv" no_secret_in_argv
  }

# Retention: copies dated 3, 8 and 30 days ago, one without a manifest, and a foreign folder.
retention_world() {
  new_case
  settings db+files "$1"
  seed_copy alpha/prod/20261014T030000Z-bbbbbbbbbb files
  seed_copy alpha/prod/20261009T030000Z-cccccccccc files
  seed_copy alpha/prod/20260917T030000Z-dddddddddd files
  mkdir -p "$dest/alpha/prod/20260101T000000Z-eeeeeeeeee" "$dest/alpha/prod/notes" "$dest/alpha/prod/2026A"
  printf 'x' > "$dest/alpha/prod/notes/keep"
}
retention_world 7
run_case "retention at 7 days" 0 run alpha.prod &&
  {
    expect "the 3-day-old copy stays" test -d "$dest/alpha/prod/20261014T030000Z-bbbbbbbbbb"
    expect "the 8-day-old copy goes" folder_gone alpha/prod/20261009T030000Z-cccccccccc
    expect "the 30-day-old copy goes" folder_gone alpha/prod/20260917T030000Z-dddddddddd
    expect "an old folder without a manifest goes too: the age is in the name" folder_gone alpha/prod/20260101T000000Z-eeeeeeeeee
    expect "the foreign folder stays" is_file "$dest/alpha/prod/notes/keep"
    expect "a near-miss name stays" test -d "$dest/alpha/prod/2026A"
    expect "the new copy stays" is_file "$dest/$FOLDER/manifest"
    expect "delete then rmdirs per expired folder, through the base remote" has_rclone '^delete catalyst-alpha-base:bkt/alpha/prod/20261009T030000Z-cccccccccc/ '
    expect "rmdirs too" has_rclone '^rmdirs catalyst-alpha-base:bkt/alpha/prod/20261009T030000Z-cccccccccc/ '
    expect "never delete the folders that stay" no_rclone '^(delete|rmdirs) .*(notes|2026A|bbbbbbbbbb|'"$ID"')'
    expect "never purge" no_rclone 'purge'
    expect "no ERROR line" no_error_line
  }
retention_world 1
run_case "retention at 1 day removes all three copies" 0 run alpha.prod &&
  {
    expect "3 days goes" folder_gone alpha/prod/20261014T030000Z-bbbbbbbbbb
    expect "the new copy stays" is_file "$dest/$FOLDER/manifest"
  }
retention_world 31
run_case "retention at 31 days keeps the copies of 3, 8 and 30 days" 0 run alpha.prod &&
  {
    expect "8 days stays" test -d "$dest/alpha/prod/20261009T030000Z-cccccccccc"
    expect "30 days stays" test -d "$dest/alpha/prod/20260917T030000Z-dddddddddd"
  }
retention_world 7
setenv FAKE_FAIL delete
run_case "a retention failure fails the run after the copy is complete" 1 run alpha.prod &&
  {
    expect "the failure names the retention" err_has 'retention'
    expect "the last stderr line names the failed step" test "$(last_err_line)" = 'catalyst-backup: retention failed'
    expect "the new copy is kept" is_file "$dest/$FOLDER/manifest"
    expect "last-success is recorded" test "$(cat "$var/alpha.prod/last-success")" = "$NOW $ID"
    expect "the new copy is not removed by the failure cleanup" no_rclone "^delete catalyst-alpha:$FOLDER/ "
  }

# Copies of the other encryption mode: the crypt remote does not see plain folders (no .bin files), so
# retention lists and deletes through the base remote, which shows every folder of either mode.
retention_world 7
destination crypt
setenv FAKE_CRYPT 1
run_case "retention in crypt mode removes the expired plain copies of the previous mode" 0 run alpha.prod &&
  {
    expect "the 8-day-old plain copy goes" folder_gone alpha/prod/20261009T030000Z-cccccccccc
    expect "the 30-day-old plain copy goes" folder_gone alpha/prod/20260917T030000Z-dddddddddd
    expect "the 3-day-old plain copy stays" test -d "$dest/alpha/prod/20261014T030000Z-bbbbbbbbbb"
    expect "the new copy stays" is_file "$dest/$FOLDER/manifest"
    expect "no deletion goes through the crypt remote" no_rclone '^(delete|rmdirs) catalyst-alpha:'
    expect "no ERROR line" no_error_line
  }

# ---- locking ---------------------------------------------------------------------------------

new_case
setenv FAKE_FLOCK_BUSY 1
run_case "a busy lock exits 75" 75 run alpha.prod &&
  {
    expect "flock -n -E 75" file_has "$log/flock.argv" '-n -E 75 9'
    expect "nothing ran" no_file "$log/docker.argv"
    expect "nothing contacted" no_file "$log/rclone.argv"
    expect "the busy run did not touch the work directory" no_file "$var/alpha.prod/work"
  }

# ---- list ------------------------------------------------------------------------------------

new_case
seed_copy alpha/prod/20261014T030000Z-bbbbbbbbbb files
seed_copy alpha/prod/20261016T030000Z-cccccccccc db+files
printf 'contents db+files\n1000 database.dmp\n24 uploads-public.tar.gz\n' > "$dest/alpha/prod/20261016T030000Z-cccccccccc/manifest"
mkdir -p "$dest/alpha/prod/20261015T030000Z-dddddddddd" "$dest/alpha/prod/notes"
printf 'x' > "$dest/alpha/prod/20261015T030000Z-dddddddddd/database.dmp"
run_case "list prints the complete copies newest first" 0 list alpha.prod &&
  {
    expect "two lines" test "$(wc -l < "$log/out" | tr -d ' ')" = 2
    expect "newest first, with bytes and contents" test "$(sed -n 1p "$log/out")" = "$(printf 'cccccccccc\t20261016T030000Z\t1024\tdb+files')"
    expect "then the older one" test "$(sed -n 2p "$log/out")" = "$(printf 'bbbbbbbbbb\t20261014T030000Z\t1\tfiles')"
    expect "a copy without a manifest is hidden" test -z "$(grep dddddddddd "$log/out")"
    expect "list takes no lock" no_file "$log/flock.argv"
  }

new_case
seed_copy alpha/prod/20261014T030000Z-bbbbbbbbbb files
seed_copy alpha/prod/20261015T030000Z-cccccccccc files
seed_copy alpha/prod/20261016T030000Z-dddddddddd files
printf 'garbage without a contents line\n' > "$dest/alpha/prod/20261016T030000Z-dddddddddd/manifest"
seed_copy alpha/prod/20261017T030000Z-eeeeeeeeee files
setenv FAKE_CAT_EMPTY 20261015T030000Z-cccccccccc
run_case "list skips a folder whose manifest reads as empty or does not parse" 0 list alpha.prod &&
  {
    expect "the two readable copies are listed" test "$(wc -l < "$log/out" | tr -d ' ')" = 2
    expect "the newest readable copy is first" test "$(cut -f1 "$log/out" | sed -n 1p)" = eeeeeeeeee
    expect "the older one follows" test "$(cut -f1 "$log/out" | sed -n 2p)" = bbbbbbbbbb
    expect "the folder with the empty manifest is skipped" test -z "$(grep cccccccccc "$log/out")"
    expect "the folder with a garbage manifest is skipped" test -z "$(grep dddddddddd "$log/out")"
    expect "every row has four fields" test -z "$(awk -F'\t' 'NF != 4' "$log/out")"
  }

new_case
seed_copy alpha/prod/20261014T030000Z-bbbbbbbbbb files
seed_copy alpha/prod/20261015T030000Z-cccccccccc files
mkdir -p "$dest/alpha/prod/20261016T030000Z-dddddddddd"
setenv FAKE_CAT_EXIT3 1
run_case "list on SFTP or FTPS skips a folder without a manifest (rclone cat exits 3)" 0 list alpha.prod &&
  {
    expect "the two copies with a manifest are listed" test "$(wc -l < "$log/out" | tr -d ' ')" = 2
    expect "the folder without a manifest is skipped" test -z "$(grep dddddddddd "$log/out")"
    expect "the expected not-found is not echoed as an ERROR" no_error_line
  }
new_case
seed_copy alpha/prod/20261014T030000Z-bbbbbbbbbb files
setenv FAKE_FAIL cat
run_case "list fails when a manifest cannot be read, with rclone's message (wrong password, network)" 1 list alpha.prod &&
  {
    expect "rclone's own message is shown" err_has 'fake rclone: cat fails'
    expect "the last stderr line names the step" test "$(last_err_line)" = 'catalyst-backup: reading the manifest failed'
    expect "no copy is printed as if nothing was wrong" test ! -s "$log/out"
  }

new_case
setenv FAKE_LSF_MISSING 1
run_case "list before the first copy of an SFTP destination prints nothing" 0 list alpha.prod &&
  {
    expect "no copies" test ! -s "$log/out"
    expect "the expected not-found is not echoed as an ERROR" no_error_line
  }
new_case
setenv FAKE_FAIL lsf
run_case "any other listing failure still fails, with its message" 1 list alpha.prod &&
  {
    expect "the failure names the listing" err_has 'listing the copies'
    expect "rclone's own message is shown" err_has 'fake rclone: lsf fails'
  }

# ---- restore ---------------------------------------------------------------------------------

RID=bbbbbbbbbb
RFOLDER="alpha/prod/20261016T030000Z-$RID"

# A complete copy at the destination: a dump, two archives and a manifest with the true sizes.
seed_full() { # <contents>
  mkdir -p "$dest/$RFOLDER"
  printf 'DB-CONTENT' > "$dest/$RFOLDER/database.dmp"
  printf 'ARCHIVE-PUBLIC' > "$dest/$RFOLDER/uploads-public.tar.gz"
  printf 'ARCHIVE-PRIVATE' > "$dest/$RFOLDER/uploads-private.tar.gz"
  {
    printf 'contents %s\n' "$1"
    [ "$1" = db+files ] && printf '10 database.dmp\n'
    printf '14 uploads-public.tar.gz\n15 uploads-private.tar.gz\n'
  } > "$dest/$RFOLDER/manifest"
  [ "$1" = files ] && rm -f "$dest/$RFOLDER/database.dmp"
  return 0
}
restore_world() { # <contents>
  new_case
  seed_full "$1"
  put_stdin "$TOKEN
"
  setenv FAKE_APP_STATUSES 'running:healthy exited:unhealthy'
}
order() { grep -v '^poll' "$log/calls" | uniq | tr '\n' ' '; }
call_count() {
  n=$(grep -c "^$1\$" "$log/calls" 2> /dev/null)
  echo "${n:-0}"
}
no_api_or_docker() { [ ! -e "$log/curl.argv" ] && [ ! -e "$log/docker.argv" ]; }

restore_world db+files
run_case "restore of an unknown id exits 4 and calls nothing" 4 restore alpha.prod cccccccccc &&
  expect "zero curl and docker calls" no_api_or_docker
restore_world db+files
rm -f "$dest/$RFOLDER/manifest"
run_case "restore of a copy without a manifest exits 4" 4 restore alpha.prod "$RID" &&
  {
    expect "zero curl and docker calls" no_api_or_docker
    expect "nothing downloaded" test "$(call_count download)" = 0
  }
restore_world db+files
setenv FAKE_CAT_EMPTY "$RID"
run_case "restore of a copy whose manifest reads as empty exits 4 and calls nothing" 4 restore alpha.prod "$RID" &&
  expect "zero curl and docker calls" no_api_or_docker
restore_world db+files
setenv FAKE_CAT_EXIT3 1
rm -f "$dest/$RFOLDER/manifest"
run_case "restore of a copy without a manifest on SFTP or FTPS exits 4" 4 restore alpha.prod "$RID" &&
  expect "zero curl and docker calls" no_api_or_docker
restore_world db+files
setenv FAKE_FAIL cat
run_case "restore fails when the manifest cannot be read, and calls nothing" 1 restore alpha.prod "$RID" &&
  {
    expect "rclone's own message is shown" err_has 'fake rclone: cat fails'
    expect "the last stderr line names the step" test "$(last_err_line)" = 'catalyst-backup: reading the manifest failed'
    expect "zero curl and docker calls" no_api_or_docker
    expect "nothing downloaded" test "$(call_count download)" = 0
  }
restore_world db+files
settings files 30
run_case "a database copy with settings that declare no database is a normal failure, not exit 3" 1 restore alpha.prod "$RID" &&
  {
    expect "the message is the last stderr line" test "$(last_err_line)" = 'catalyst-backup: the copy holds a database but the settings of alpha.prod declare none'
    expect "zero curl and docker calls" no_api_or_docker
    expect "nothing downloaded" test "$(call_count download)" = 0
  }
restore_world db+files
setenv FAKE_LSF_MISSING 1
run_case "restore on a destination without the folder exits 4" 4 restore alpha.prod "$RID" &&
  expect "zero curl and docker calls" no_api_or_docker
restore_world db+files
put_stdin ''
run_case "restore without the token on stdin exits 2" 2 restore alpha.prod "$RID" &&
  expect "zero curl and docker calls" no_api_or_docker
restore_world db+files
setenv FAKE_FLOCK_BUSY 1
run_case "restore while the identity is locked exits 75" 75 restore alpha.prod "$RID" &&
  expect "zero curl and docker calls" no_api_or_docker

restore_world db+files
run_case "restore of a database copy succeeds" 0 restore alpha.prod "$RID" &&
  {
    expect "the order: download, verify, stop, import, volumes, start" test "$(order)" = 'download verify stop import extract start '
    expect "the application is polled until it is stopped" test "$(call_count poll-app)" = 2
    expect "the import is polled until it finishes" test "$(call_count poll-import)" = 2
    expect "the start is polled until finished" test "$(call_count poll-deploy)" = 2
    expect "the import asks for the server source" file_has "$log/curl.stdin" 'source'
    expect "with replace_existing" file_has "$log/curl.stdin" 'replace_existing'
    expect "from the restore directory" file_has "$log/curl.stdin" "$var/alpha.prod/restore/database.dmp"
    expect "both volumes are extracted" test "$(call_count extract)" = 2
    expect "the public archive is the stdin of its extraction" test "$(cat "$log/extracted.u1-uploads-public")" = ARCHIVE-PUBLIC
    expect "the private archive too" test "$(cat "$log/extracted.u1-uploads-private")" = ARCHIVE-PRIVATE
    expect "extraction empties the volume and extracts as GNU tar" file_has "$log/docker.argv" "run --rm -i -v u1-uploads-public:/v $HELPER_IMAGE sh -c find /v -mindepth 1 -delete && tar -C /v -xzpf -"
    expect "the restore directory is gone" no_temp
    expect "the token authenticates every call" test "$(grep -c "Authorization: Bearer $TOKEN" "$log/curl.stdin")" = "$(grep -c '^request = ' "$log/curl.stdin")"
    expect "the token is in no argv" no_secret_in_argv
    expect "the token is not printed" file_lacks "$log/out" "$TOKEN"
    expect "the token is not in stderr" file_lacks "$log/err" "$TOKEN"
    expect "the response body is never printed" file_lacks "$log/out" SENSITIVE-LOG-BODY
    expect "the stop is POST" file_has "$log/curl.argv" 'http://localhost:8000/api/v1/applications/u1/stop'
    expect "the import goes to the database uuid" file_has "$log/curl.argv" 'http://localhost:8000/api/v1/databases/pg9/imports'
    expect "no ERROR line" no_error_line
  }

new_case
run_case "a copy taken by run ..." 0 run alpha.prod &&
  {
    expect "the manifest does not list itself" test -z "$(grep ' manifest$' "$dest/$FOLDER/manifest")"
    put_stdin "$TOKEN
"
    setenv FAKE_APP_STATUSES 'exited:unhealthy'
    rm -rf "$log" && mkdir -p "$log"
    run_case "... restores with the manifest it wrote" 0 restore alpha.prod "$ID"
  }

restore_world files
run_case "restore of a files copy never touches the database" 0 restore alpha.prod "$RID" &&
  {
    expect "no import call" test "$(call_count import)" = 0
    expect "the volumes are restored" test "$(call_count extract)" = 2
    expect "the order: stop, volumes, start" test "$(order)" = 'download verify stop extract start '
  }
restore_world db+files
printf 'contents files\n14 uploads-public.tar.gz\n15 uploads-private.tar.gz\n' > "$dest/$RFOLDER/manifest"
run_case "restore does exactly what the manifest records" 0 restore alpha.prod "$RID" &&
  expect "no import although the settings declare a database" test "$(call_count import)" = 0

restore_world db+files
setenv FAKE_IMPORT_STATUSES 'queued error'
run_case "an import failure still starts the backend" 1 restore alpha.prod "$RID" &&
  {
    expect "the failure names the import" err_has 'database import'
    expect "the last stderr line, which the CLI reports, names the failed step" test "$(last_err_line)" = 'catalyst-backup: database import failed'
    expect "the backend restart is still announced before it" err_has 'starting the backend again'
    expect "no volume was touched" test "$(call_count extract)" = 0
    expect "the backend is started again" test "$(call_count start)" = 1
    expect "the restore directory is gone" no_temp
    expect "the token is not in stderr" file_lacks "$log/err" "$TOKEN"
  }
restore_world db+files
setenv FAKE_IMPORT_CODE 403
run_case "a refused import request fails the restore" 1 restore alpha.prod "$RID" &&
  {
    expect "the failure names the import" err_has 'database import'
    expect "the backend is started again" test "$(call_count start)" = 1
  }

restore_world db+files
setenv FAKE_EXTRACT_EXIT 2
run_case "a hostile archive (tar exit 2) fails at the volume step" 1 restore alpha.prod "$RID" &&
  {
    expect "the failure names the volume step" err_has 'volume'
    expect "and it is the last stderr line" test "$(last_err_line)" = 'catalyst-backup: volume uploads-public failed'
    expect "the backend is started again" test "$(call_count start)" = 1
    expect "the restore directory is gone" no_temp
    expect "the extraction was not repeated for the next volume" test "$(call_count extract)" = 1
  }

restore_world db+files
setenv FAKE_START_CODE 500
run_case "a start failure fails the restore, naming the start" 1 restore alpha.prod "$RID" &&
  {
    expect "the failure names the start" err_has 'start'
    expect "the start is not retried by the trap" test "$(call_count start)" = 1
    expect "the restore directory is gone" no_temp
  }
restore_world db+files
setenv FAKE_DEPLOY_STATUSES 'in_progress failed'
run_case "a failed start deployment fails the restore" 1 restore alpha.prod "$RID" &&
  {
    expect "the failure names the start" err_has 'start'
    expect "no second start" test "$(call_count start)" = 1
  }
restore_world db+files
setenv FAKE_STOP_CODE 500
run_case "a refused stop fails the restore and starts the backend" 1 restore alpha.prod "$RID" &&
  {
    expect "the failure names the stop" err_has 'stop'
    expect "no import, no extraction" test "$(call_count import)$(call_count extract)" = 00
    expect "the backend is started again" test "$(call_count start)" = 1
  }

# An SSH session without a tty may deliver HUP or PIPE when the client goes away: the backend, stopped
# by the restore, is started again and the restore directory is removed.
for signal in HUP PIPE TERM INT; do
  restore_world db+files
  setenv FAKE_SIGNAL_AT extract
  setenv FAKE_SIGNAL "$signal"
  run_case "$signal during a restore after the stop starts the backend again" 1 restore alpha.prod "$RID" &&
    {
      expect "the backend is started again" test "$(call_count start)" = 1
      expect "the restore directory is gone" no_temp
      expect "the second volume was not touched" test "$(call_count extract)" = 1
      expect "the token is not in stderr" file_lacks "$log/err" "$TOKEN"
    }
done
for signal in HUP PIPE; do
  new_case
  setenv FAKE_SIGNAL_AT tar
  setenv FAKE_SIGNAL "$signal"
  run_case "$signal during a run removes the work directory and records no success" 1 run alpha.prod &&
    {
      expect "temp removed" no_temp
      expect "last-success untouched" no_file "$var/alpha.prod/last-success"
      expect "nothing was uploaded" no_rclone '^copy '
    }
done

# The client is gone and stdout and stderr are a closed pipe: the cleanup's own messages must not
# abort it (a SIGPIPE inside the exit trap would skip the backend start and the removal).
restore_world db+files
setenv FAKE_SLOW_STOP 1
run_piped 2 restore alpha.prod "$RID"
echo "case: a restore whose client vanished after the stop still cleans up"
expect "the restore stopped the backend" test "$(call_count stop)" = 1
expect "the backend is started again" test "$(call_count start)" = 1
expect "the restore directory is gone" no_temp
expect "no import was attempted" test "$(call_count import)" = 0
new_case
setenv FAKE_SLOW_UPLOAD 1
setenv FAKE_CHATTY 1
run_piped 4 run alpha.prod
echo "case: a run whose client vanished during the upload removes its folder at the destination"
expect "the new folder was deleted" has_rclone "^delete catalyst-alpha:$FOLDER/ "
expect "and its directory" has_rclone "^rmdirs catalyst-alpha:$FOLDER/ "
expect "the folder is gone from the destination" folder_gone "$FOLDER"
expect "the work directory is gone" no_temp
expect "no success is recorded" no_file "$var/alpha.prod/last-success"

restore_world db+files
setenv FAKE_FAIL download
run_case "a download failure stops before any API call" 1 restore alpha.prod "$RID" &&
  {
    expect "the failure names the download" err_has 'download'
    expect "no curl and no docker call" no_api_or_docker
    expect "the restore directory is gone" no_temp
  }
restore_world db+files
printf 'contents db+files\n999 database.dmp\n14 uploads-public.tar.gz\n15 uploads-private.tar.gz\n' > "$dest/$RFOLDER/manifest"
run_case "a download whose sizes differ from the manifest fails before the stop" 1 restore alpha.prod "$RID" &&
  {
    expect "the failure names the verification" err_has 'verification'
    expect "no curl and no docker call" no_api_or_docker
    expect "the restore directory is gone" no_temp
  }

restore_world db+files
run_case "the download is verified by hash on a hash destination" 0 restore alpha.prod "$RID" &&
  expect "check --one-way" test "$(cat "$log/verify")" = 'check 0'
restore_world db+files
setenv FAKE_HASHES ''
run_case "the download is verified by byte comparison without a hash" 0 restore alpha.prod "$RID" &&
  {
    expect "check --download" test "$(cat "$log/verify")" = 'check 1'
    expect "no ERROR line" no_error_line
  }
restore_world db+files
settings db+files 30
destination crypt
run_case "an encrypted download with a base hash uses cryptcheck" 0 restore alpha.prod "$RID" &&
  expect "cryptcheck" test "$(cat "$log/verify")" = 'cryptcheck 0'
restore_world db+files
settings db+files 30
destination crypt
setenv FAKE_HASHES ''
run_case "an encrypted download without a base hash uses check --download" 0 restore alpha.prod "$RID" &&
  expect "check --download" test "$(cat "$log/verify")" = 'check 1'

if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed"
  exit 1
fi

echo "all checks passed"
