#!/usr/bin/env sh

# Rebuilds a core package when an incoming revision changed its sources.
#
# Why this exists: `backend` resolves `@aurorajs.dev/core-back` (and `frontend`
# `@aurorajs.dev/core-front`) through the workspace link, which points at the
# package's `dist`, not its `src` — no jest `moduleNameMapper` bridges them. The
# packages rebuild themselves on install through their own
# `"prepare": "pnpm run build"`, so every fresh `pnpm install` — local, CI, and a
# dispatched slot — is correct by construction.
#
# A `git pull` is the one path that is NOT an install. Until 2026-09-16
# `packages/core-back/dist` was tracked, so a pull carried the rebuilt output
# with it and hid the gap; now that it is untracked (and core-front never
# tracked its own), a pull brings new sources and leaves the stale `dist` in
# place. The symptom is a type error in the CONSUMER about a symbol that plainly
# exists in the source — the exact shape that cost T-94 an attempt.
#
# Called from the `post-merge` and `post-checkout` hooks with the revision range
# that just arrived. Best effort by design: a missing `pnpm` (a GUI client runs
# hooks with a minimal PATH) prints how to recover and exits 0 rather than
# failing a checkout that already succeeded.

set -e

from="$1"
to="$2"

[ -n "$from" ] && [ -n "$to" ] || exit 0
[ "$from" = "$to" ] && exit 0

changed=$(git diff-tree -r --name-only "$from" "$to" 2>/dev/null || true)
[ -n "$changed" ] || exit 0

for package in core-back core-front; do
  echo "$changed" | grep -q "^packages/$package/src/" || continue

  if ! command -v pnpm > /dev/null 2>&1; then
    echo "core packages: pnpm is not on PATH, so packages/$package was NOT rebuilt." >&2
    echo "  Its dist is now older than its sources. Run this before your next test run:" >&2
    echo "    pnpm --filter @aurorajs.dev/$package build" >&2
    exit 0
  fi

  echo "core packages: sources of $package changed — rebuilding its dist…"
  pnpm --filter "@aurorajs.dev/$package" build || {
    echo "core packages: the build of $package FAILED. Its dist is stale." >&2
    echo "  Fix the build, or run: pnpm --filter @aurorajs.dev/$package build" >&2
    exit 0
  }
done
