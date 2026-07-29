## Context

`src/commands/generate/index.ts` already collects the `.origin` paths produced
by a run into `originFiles` and, at a single seam (`index.ts:132-138`), prints a
closing hint when that array is non-empty, then exits. It never prompts. This
non-interactive guarantee was a deliberate decision in the archived change
`2026-05-12-decouple-review-and-add-origin-subcommand`, whose `design.md` listed
"auto-detect non-TTY" as a deferred non-goal. This change picks up that deferred
item.

The interactive walk-through lives in `src/commands/origin/review.ts`: a
`while` loop that calls `discoverOrigins()`, prompts with `@inquirer/select`,
optionally opens `code --diff`, and dispatches to the domain functions
`acceptOrigin` / `rejectOrigin` / `ignoreOrigin`. That loop is the behaviour we
want to also reach from `generate` — without duplicating it.

The two consumers of `generate` have opposite ergonomic needs: a human on a
terminal wants the walk-through automatically; an agent or CI runner must never
block on a prompt. A TTY check distinguishes them, and explicit flags cover the
cases where the check guesses wrong.

## Goals / Non-Goals

**Goals:**

- `generate` runs the interactive walk-through automatically when attached to a
  TTY, and stays non-interactive (current behaviour) otherwise.
- `--review` and `--no-review` give an explicit, mutually exclusive override in
  both directions.
- The walk-through has exactly one implementation, shared by `origin review`
  and `generate`'s interactive mode. No action or prompt logic is duplicated.
- The automation contract is preserved: non-TTY and `--no-review` never prompt.

**Non-Goals:**

- Changing the contents of `.origin` files or the `mergePreservationRegions`
  flow that produces them.
- Adding a `--json` surface to `generate` (separate concern).
- Changing the scriptable `origin` verbs (`list`/`diff`/`accept`/`reject`/
  `ignore`) or the domain layer under `src/origin/domain/`.
- Making the walk-through pick up `.origin` files created by *other* processes
  mid-review (see Decision 3).

## Decisions

### Decision 1 — TTY detection via `process.stdout.isTTY`, flags take precedence

A pure resolver settles the mode from three inputs:

```
resolveReviewMode({ review, noReview, isTty }): 'interactive' | 'skip'
  review   === true → 'interactive'
  noReview === true → 'skip'
  otherwise         → isTty ? 'interactive' : 'skip'
```

The command reads `process.stdout.isTTY` once and passes it in. Keeping
resolution in a pure function makes the precedence unit-testable without
spawning a process or a prompt.

**Why `stdout` and not `stdin`:** the walk-through writes prompts to stdout; if
stdout is piped/redirected the prompt UI is meaningless. This matches the `git
pager` / `ls --color=auto` convention.

**Alternative considered — keep non-interactive default, add only `--review`
(opt-in flag, no TTY detection).** Simpler, zero risk of surprising anyone, but
it does not deliver the actual goal (the human still types something every
time). Rejected; TTY detection is the whole point. The `--review` flag is still
added, but as an override, not the only trigger.

### Decision 2 — Extract the walk-through into a shared review-session module

The loop currently inside `review.ts` moves to a new module under `src/origin/`
(proposed: `src/origin/interactive/review-session.ts`) exporting something like:

```ts
export async function runReviewSession(
  entries: OriginEntry[],
  io?: ReviewSessionIo,   // injectable prompt + diff for tests; defaults to inquirer + code --diff
): Promise<void>
```

`src/commands/origin/review.ts` becomes a thin shell: `discoverOrigins()` →
`runReviewSession(entries)`. `generate` calls the same function with the
`OriginEntry[]` derived from its run. The action dispatch (`acceptOrigin` etc.)
and the `code --diff` helper move with the loop, so the single-source-of-truth
contract now covers the *orchestration* too, not just the domain calls.

**Why a new module and not reuse `review.ts` directly:** importing a command
class to run its `run()` is awkward (oclif lifecycle, parsing) and couples
`generate` to a sibling command. A plain function is the clean seam.

**Alternative considered — have `generate` shell out to `catalyst origin
review` as a subprocess.** Avoids the refactor but spawns a process, loses the
scoped file set (it would review *all* origins under cwd, not just this run's),
and complicates testing. Rejected.

### Decision 3 — `generate` interactive mode reviews only the run's own origins

`generate` passes the `OriginEntry[]` derived from this run's `originFiles`, not
a fresh `discoverOrigins()` over cwd. The session refreshes "remaining" by
re-checking which entries still have a `.origin` on disk (an entry is done when
its `.origin` is gone), instead of re-scanning cwd each iteration.

This keeps `generate` scoped to what it just produced and is more predictable.
For `origin review` the entry list is the full cwd discovery, so behaviour is
effectively unchanged except for one edge: the current `review.ts` re-scans cwd
every iteration and would surface `.origin` files that appeared *during* the
review; the existence-refresh approach does not. That edge is not a real
workflow and the change makes the loop deterministic and testable — accepted as
a deliberate simplification.

### Decision 4 — Flags declared mutually exclusive at the oclif layer

```ts
review:    Flags.boolean({ description: 'Force interactive review of .origin files.', exclusive: ['no-review'] }),
'no-review': Flags.boolean({ description: 'Skip interactive review of .origin files.', exclusive: ['review'] }),
```

oclif raises the exclusivity error before `run()` proceeds, so the spec scenario
"`--review` and `--no-review` are mutually exclusive" needs no hand-written
guard. (`--no-review` was a valid flag in a pre-decouple version and is being
re-introduced here with new semantics — it now means "skip", not "the only way
to avoid the prompt".)

### Decision 5 — Testability

- `resolveReviewMode` is unit-tested across all branches (flags × TTY) with no
  I/O.
- `runReviewSession` is unit-tested with an injected `io` stub that scripts the
  prompt answers and records the domain calls — no real inquirer, no VS Code.
- `generate` command tests cover the non-TTY auto-skip path (the natural state
  under `@oclif/test`'s captured stdout) and assert the closing line; the
  interactive branch is asserted by injecting a fake session runner or by
  unit-testing `resolveReviewMode` + `runReviewSession` directly, since driving
  real prompts through `runCommand` is not feasible.

## Risks / Trade-offs

- **CI/agent harness that allocates a PTY would be detected as interactive and
  hang.** → `process.stdout.isTTY` is falsy under Claude Code's Bash tool,
  piped output, and most CI; for the rare PTY-allocating runner, `--no-review`
  is the documented, explicit escape. The dangerous default (hang) only happens
  when the harness *both* allocates a PTY *and* omits `--no-review`.
- **Behaviour change surprises existing human users** who relied on `generate`
  being silent. → It is an additive, generally-desirable behaviour (they now see
  proposals instead of forgetting them); `--no-review` restores the old flow,
  and `CHANGELOG.md` documents it.
- **`origin review` loses mid-review re-scan of cwd** (Decision 3). → Not a real
  workflow; gain is determinism and testability.
- **Refactor risk: moving the loop out of `review.ts`.** → Covered by keeping
  `review.ts` behaviour identical (thin shell over `runReviewSession`) and by
  the existing `origin review` tests plus new session unit tests.

## Migration Plan

1. Add `resolveReviewMode` + `runReviewSession` (extract from `review.ts`), with
   unit tests.
2. Rewire `review.ts` to the shared session (no behaviour change).
3. Add `--review` / `--no-review` flags and the mode branch to `generate`.
4. Update `CLAUDE.md` "Origin file management", regenerate `docs/generate.md`
   via `pnpm prepack`, add a `CHANGELOG.md` "Unreleased" note.

No data migration, no rollback complexity: the flags are additive and the
non-TTY path is byte-for-byte the current behaviour. Reverting is removing the
branch and the two flags.

## Open Questions

- ~~After an interactive session where the user picks "Finish" with origins still
  pending, should `generate` still print the closing hint naming the residual
  count?~~ **Resolved: yes.** After `runReviewSession` returns, `generate`
  re-checks which of its produced `.origin` files still exist on disk and, if
  any remain, logs the existing closing summary line with the residual count.
  If the session cleared them all, no hint is logged. Now captured as a spec
  requirement, not an open question.
