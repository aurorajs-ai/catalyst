# Archive memo — decouple-review-and-add-origin-subcommand

## What landed

- Decoupled `.origin` file review from `catalyst generate`. The
  `--no-review` flag is removed; `generate` no longer triggers an
  interactive prompt at the end of the run.
- New `catalyst origin` topic with six subcommands: `list`, `diff`,
  `accept`, `reject`, `ignore`, `review`. The five non-`review`
  commands accept a flexible pathspec (file, `.origin` path, or
  directory; absent = recursive cwd) and a `--json` flag.
- Ports-and-adapters layout under `src/origin/` (commit `71b8bbc`,
  branch `main`):
  - `src/origin/domain/` — pure synchronous functions
    (`discoverOrigins`, `acceptOrigin`, `rejectOrigin`,
    `ignoreOrigin`, `unifiedDiff`).
  - `src/commands/origin/` — six thin oclif command shells.
  - `src/commands/origin/review.ts` is an interactive orchestrator
    that imports the SAME domain functions as the scriptable verbs.
- `src/generator/engine/review-overwrites.ts` deleted outright.
- New direct dependency: `diff` (npm package, in-process diff
  generation; no shell-out).

## Breaking nature and SemVer

This is a **BREAKING CHANGE**. The next published version of
`@aurorajs.dev/catalyst-cli` MUST be `3.0.0` per SemVer. Two
breaking surfaces:

1. The `--no-review` flag on `catalyst generate` is removed. Scripts
   passing it now get an oclif "unknown flag" error.
2. `catalyst generate` no longer runs the interactive review prompt
   at the end of its execution. Anyone who depended on the prompt
   walk-through must now invoke `catalyst origin review` after
   `generate`.

The bump to `3.0.0` itself is performed by the release workflow, not
by this change.

## Downstream migration

### For AI / CI / scripts
Drop `--no-review` from any `catalyst generate …` invocations. The
on-disk behaviour is unchanged for them (origins were already left in
place when `--no-review` was passed). Optionally, follow `generate`
with `catalyst origin <accept|reject|ignore>` to act on origins
non-interactively.

### For humans who relied on the prompt walk-through
Chain `catalyst origin review` after `catalyst generate`. The
interactive tree (inquirer file picker + optional VS Code diff +
action menu) is identical to the pre-`3.0.0` behaviour and is now
also accessible as scriptable verbs.

```sh
# Previous (1.x → 2.x): one command, interactive at the end
catalyst generate front module --name=iam/account

# Now (3.x): two commands, review is opt-in and separate
catalyst generate front module --name=iam/account
catalyst origin review   # opens the same interactive tree
```

## Regeneration impact

None on the generator output. This change does not modify any
template, lockfile contract, preservation-region marker, or emitted
file shape. The `.origin` files written by `generate` are
byte-identical to those produced before this change. Only the
management surface changes.

## Idempotency & atomicity guarantees

- `accept`/`reject`/`ignore` are idempotent on missing `.origin`:
  exit 0 with `{"status":"noop","reason":"no origin file"}` in
  `--json` mode.
- `accept` is atomic via `fs.renameSync` on POSIX. On Windows,
  `fs.renameSync` does not overwrite an existing target, so the
  implementation falls back to `unlink` + `rename` with a documented
  non-atomic window. CI does not cover Windows; flagged as known
  technical debt.

## Follow-up (deferred, separate proposal expected)

The next proposal in the AI-friendly CLI arc:

- Add a `--json` flag to `catalyst generate` for a stable,
  parseable summary of generated / overwritten / origin-pending
  outcomes.
- Auto-detect non-TTY / `AURORA_AI=1` and default to JSON output.
- Clean up residual chalk / emoji noise inside `generate`'s log
  lines that still target human eyes only.

Those changes land as deltas to `module-generation-cli` — the same
capability formalized here.

## Cross-references

- Proposal & design: `openspec/changes/archive/<this-folder>/proposal.md`
  and `design.md`.
- Materialized capability: `openspec/specs/module-generation-cli/spec.md`
  (extended with the new requirements after this archive).
- Commit: `71b8bbc feat(cli)!: add catalyst origin subcommand,
  remove --no-review`.
- CHANGELOG entry: see `CHANGELOG.md` under "Unreleased" (BREAKING
  CHANGE in the "Changed" section).
- Test coverage: `test/origin/domain/{origin-file,actions,diff}.test.ts`
  (29 passing scenarios covering path round-trip, discovery walk,
  three action verbs, and unified diff output).
