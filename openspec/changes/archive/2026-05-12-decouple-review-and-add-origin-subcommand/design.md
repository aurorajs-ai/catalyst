## Context

`catalyst generate` currently does two jobs:

1. **Generation** — load YAML schemas, run handlers, write files, log
   per-file outcomes (`[FILE OVERWRITE]`, `[ORIGIN FILE CREATED]`,
   `[REGION PRESERVED]`, etc.).
2. **Review** — after generation, walk the user through any `.origin`
   files via inquirer prompts and (optionally) `code --diff`.

The two jobs are bundled in a single oclif command invocation, and the
review job lives in `src/generator/engine/review-overwrites.ts`. The
review step is gated by `flags.noReview || !process.stdout.isTTY`.

This bundling has two costs that have emerged in practice:

- **AI / automation cannot drive the prompts.** Claude Code, Aider,
  CI runners, and shell scripts cannot answer inquirer questions. They
  must pass `--no-review`, which leaves `.origin` files in limbo with
  no tooling to inspect or act on them.
- **The review state machine has no machine surface.** The four
  actions (`delete`, `replace`, `ignore`, `finish`) only exist as
  menu choices inside `manageOriginFiles`. There's no way to invoke
  "accept this .origin" or "reject this .origin" non-interactively.

The fix is to separate the two jobs cleanly and give the review job
its own command surface. The interactive flow is preserved as one
specific orchestration of the review surface — not the only one.

### Ground truth about `.origin` semantics

A subtlety that bit my early design and is worth fixing in writing:

```
When `--force` triggers regeneration and the user has modified the file:
  <file>                      ← LEFT UNTOUCHED (user's modified content)
  <file>.origin.<ext>         ← WRITTEN (the NEW proposed content, with
                                user's preservation regions merged in)
```

The `.origin` file is **the codegen's proposal**, not the user's old
version. The user's current file on disk is their own work, preserved.
The review question is therefore "do I adopt the proposal, or stick
with what I have?".

This drives the action naming for the new commands:

| Action verb | What it does | Replaces today's |
|---|---|---|
| `accept` | adopt the proposal: rename `.origin` over current | `replace` |
| `reject` | reject the proposal: delete `.origin`, keep current | `delete` |
| `ignore` | reject AND mark file as "skip future regens" | `ignore` |

## Goals / Non-Goals

**Goals:**

- Decouple generation from review so AI and automation can drive each
  independently.
- Preserve the existing interactive UX (inquirer tree + VS Code diff)
  as an opt-in subcommand (`catalyst origin review`).
- Enforce a single source of truth: the interactive review and the
  scriptable verbs call the SAME pure domain functions. A bug fix in
  `acceptOrigin` benefits both code paths.
- Make every non-interactive verb idempotent and atomic so that AI
  retries are safe.
- Provide a unified-diff output that does NOT depend on the host OS
  having `git` or `diff` installed.
- Remove `--no-review` outright. It was a coupling artifact; with
  review decoupled, the flag has no meaning.

**Non-Goals:**

- Designing `catalyst generate --json` output. That is the next
  proposal in the AI-friendly arc and has its own surface (output
  schema, chalk removal, auto-detect non-TTY). Bundling it here would
  double the scope.
- Removing `inquirer` as a dependency. Other commands (`add`,
  `pipeline`, `sheets/*`, `ai/*`) still use it. The `origin review`
  command continues to use it; only the AI-facing verbs avoid it.
- Modifying the contents that go INTO `.origin` files. The
  `mergePreservationRegions` flow that produces them stays exactly
  as it is. This change only manages them after they exist.
- Supporting glob pathspecs (`origin accept "**/*.ts"`). Filesystem
  recursion under a directory covers the common case. Globs are a
  future extension if real demand surfaces.

## Decisions

### Decision 1: Ports-and-adapters layout (`src/origin/`)

**Choice:** A new top-level subdomain `src/origin/` modelled on
`src/deploy/` (the existing `provision` module). Three concerns:

```
src/origin/
  domain/
    origin-file.ts    pure: discoverOrigins, toCurrentPath, toOriginPath
    actions.ts        pure: acceptOrigin, rejectOrigin, ignoreOrigin
    diff.ts           pure: unifiedDiff (wraps npm `diff`)
  (no ports/, no adapters/ — the I/O surface is just `node:fs` directly,
   which is acceptable for a CLI-local domain. Inquirer and chalk live
   in the command files, not here.)
```

Each domain function is a pure synchronous function with `node:fs`
as its only side-effecting dependency. Return values describe the
outcome (`'applied' | 'noop'`, plus the path acted on) so command-layer
code can format JSON or text consistently. No `console.log`, no
`process.exit`, no chalk colours, no prompts inside `domain/`.

**Rationale:**

- The codebase already commits to this pattern for `provision`
  (`src/deploy/`). Repeating it makes the architecture predictable.
- Pure functions are testable in isolation with a real `fs` against a
  temp directory — no need to mock inquirer or oclif.
- The single-source-of-truth promise is structural: the interactive
  command (`review.ts`) imports the same `acceptOrigin` /
  `rejectOrigin` / `ignoreOrigin` that the AI-facing commands import.

**Alternatives considered:**

- **Keep logic inside `src/commands/origin/*.ts`.** Would mean each
  command duplicates the action logic OR shares it through a sibling
  helper file (`src/commands/origin/shared.ts`). Either way the
  domain isn't clearly separated and tests have to load the command
  classes. Rejected.
- **Reuse `src/generator/engine/review-overwrites.ts` directly.** That
  file mixes domain logic with inquirer flow control. Moving it
  verbatim would propagate the coupling. We split it cleanly instead.

### Decision 2: Action semantics — `accept` adopts, `reject` keeps mine

**Choice:** The verbs describe the user's stance toward THE PROPOSAL
the codegen makes (the `.origin` file), not toward the file on disk.

- `accept` = adopt the proposal. `fs.renameSync(originPath, currentPath)`
  — atomic on POSIX, overwrites current.
- `reject` = reject the proposal. `fs.unlinkSync(originPath)`. Current
  file untouched.
- `ignore` = reject + mark file as ignored going forward. Prepend
  marker, then `fs.unlinkSync(originPath)`.

**Rationale:**

- This is the natural reading for English/Spanish speakers thinking
  "what should I do with this PROPOSAL?".
- It matches the today's-menu labels in `review-overwrites.ts`:
  "Replace current file with origin file" → that IS adopting the
  proposal, so it becomes `accept`. "Delete origin file" → that IS
  keeping mine, so it becomes `reject`.
- The opposite naming ("accept = keep mine, the proposal is rejected
  by default") confused everyone in conversation and was rejected on
  cognitive-load grounds.

**Alternatives considered:**

- **`adopt` / `discard` / `ignore`.** More precise English but
  unusual in CLI vocabulary. Rejected on familiarity grounds —
  `accept`/`reject` is the GitHub PR / kubectl idiom users know.
- **`apply` / `skip` / `ignore`.** `apply` clashes with Terraform/
  kubectl semantics (where `apply` is "write state to target") and
  would suggest re-running generation, not deciding about an existing
  `.origin`. Rejected.

### Decision 3: Pathspec semantic — file or directory, no `--all` flag

**Choice:** All five non-`review` commands accept an optional
positional `pathspec` argument:

| Form | Behaviour |
|---|---|
| no arg | start from `process.cwd()`, recurse |
| file path (`backend/foo.ts`) | act on that file's `.origin` if present |
| `.origin` path (`backend/foo.ts.origin.ts`) | normalised to the current file path, then acted on |
| directory path | recurse under it, act on every `.origin` found |

No `--all` flag. The no-arg form already means "all under cwd".

**Rationale:**

- Matches `git add <pathspec>`, `kubectl apply -f <path>`,
  `prettier <path>` — established CLI muscle memory.
- The previous design had `--all` as a separate flag. Once we accept
  directories, `--all` collapses into "the no-arg case" with zero
  loss of expressiveness. One fewer concept.
- Glob support (`**/*.ts`) is omitted intentionally. Adding it later
  is non-breaking; pre-emptively designing for it is not warranted.

**Alternatives considered:**

- **Require explicit `--all` for the no-arg form.** Safer (no
  accidental bulk operations) but doubles the typing for the
  overwhelming common case. Rejected.
- **Multiple positional pathspecs** (`origin accept a.ts b.ts c.ts`).
  Useful but pushes complexity into argv parsing. If real demand
  surfaces it can be added later as a non-breaking extension.

### Decision 4: Idempotent no-op on missing `.origin`

**Choice:** When `accept` / `reject` / `ignore` is invoked on a path
that has no corresponding `.origin` file, the command SHALL:

- exit 0
- in JSON mode: emit `{"status":"noop","reason":"no origin file at <path>"}`
- in text mode: log a single line `[NOOP] <path> — no origin file`

This applies per file. If a directory pathspec yields zero `.origin`
files, the command exits 0 with an empty-result envelope; this is not
an error.

**Rationale:**

- AI agents retry. A `reject backend/foo.ts` invoked twice should not
  fail the second time — the first invocation already rejected and the
  intent is satisfied.
- It also enables a useful pattern: `origin accept backend/foo.ts &&
  origin accept backend/bar.ts` — if the first one had no `.origin`
  for whatever reason (concurrent regen, prior accept), the chain
  continues.

**Alternatives considered:**

- **Strict mode (exit non-zero on missing `.origin`).** Forces
  scripts to check existence before acting. Adds boilerplate for the
  common safe case. Rejected.
- **A `--strict` flag for callers who want failure-on-missing.** Could
  be added later if needed. Not worth designing pre-emptively.

### Decision 5: Diff via npm `diff` package, not shell-out

**Choice:** Use the `diff` npm package (`createTwoFilesPatch`) to
produce unified diffs in `origin diff`. Do NOT shell out to system
`diff -u` or `git diff --no-index`.

**Rationale:**

- Cross-platform: works identically on Linux, macOS, Windows. No
  reliance on `diff` being installed or being a GNU build.
- No dependency on git being installed or the files being inside a
  git repo. `origin diff` works in any directory.
- The `diff` package is small (~14KB minified), well-maintained, and
  used elsewhere in the Node ecosystem (jest, prettier, etc.).
- Coloured output is added in the command layer with chalk on TTY
  and stripped on non-TTY / `--json` mode. Domain `unifiedDiff`
  returns the raw plain-text patch.

**Alternatives considered:**

- **Shell out to `git diff --no-index --no-color`.** Nicer default
  format but requires git + handles edge cases (paths outside the
  repo) awkwardly. Rejected.
- **Shell out to POSIX `diff -u`.** Lightest dependency-wise but
  Windows users without WSL would lose this command. Rejected.

### Decision 6: `origin review` is an interactive orchestrator, not a parallel implementation

**Choice:** `src/commands/origin/review.ts` is implemented as:

```
import { discoverOrigins } from '../../origin/domain/origin-file.js';
import {
  acceptOrigin,
  rejectOrigin,
  ignoreOrigin,
} from '../../origin/domain/actions.js';

// loop:
//   files = discoverOrigins(cwd)
//   selected = await inquirer.select(files)
//   try { execFile('code', ['--diff', current, origin]) } catch {}
//   action = await inquirer.select(['accept','reject','ignore','finish'])
//   match action:
//     accept → acceptOrigin(selected)
//     reject → rejectOrigin(selected)
//     ignore → ignoreOrigin(selected)
//     finish → break
```

The command file contains zero action logic — just orchestration of
prompts plus calls to the same three domain functions the AI uses.

**Rationale:**

- The whole point of the ports-and-adapters split is that the
  interactive flow and the AI flow share one truth. If `review.ts`
  reimplemented "delete the .origin file" itself, a future bug fix in
  `rejectOrigin` would miss it. Forbidden by design.

**Alternatives considered:**

- **Keep `review-overwrites.ts` verbatim and just add new commands.**
  Two implementations of the same actions diverge. Rejected (this is
  the whole reason this change exists).
- **Drop the interactive flow entirely (option A from the explore
  conversation).** UX regression for humans who relied on the VS
  Code diff and the prompt walk-through. Rejected; the maintenance
  cost of keeping `review.ts` is near zero because the heavy logic
  lives in the domain layer.

### Decision 7: SemVer bump to `3.0.0`

**Choice:** Removing `--no-review` is a breaking flag-surface change.
Existing scripts that pass `--no-review` (passing it today produces
the same on-disk behaviour as not running review at all) will see an
oclif "unknown flag" error after this change. That qualifies for a
major bump. The next published release is therefore `3.0.0`. The bump
itself is performed by the release workflow; this change flags the
breaking nature in `CHANGELOG.md` "Unreleased".

**Migration:** any script passing `--no-review` should remove the
flag. The end-of-run behaviour is now identical for everyone (no
prompt, origins on disk). If the script wanted to ACT on origins
afterwards (which `--no-review` did not support), it can now do so
via `catalyst origin accept|reject|ignore`.

## Risks / Trade-offs

- **Risk:** Humans accustomed to the end-of-`generate` review prompt
  miss it and assume their `.origin` files vanished. **Mitigation:**
  the closing log of `generate` lists the count and points at
  `catalyst origin list` and `catalyst origin review`. The
  CHANGELOG entry documents the change loudly.

- **Risk:** `fs.renameSync` is atomic on POSIX but on Windows it
  fails if the destination exists. **Mitigation:** the domain
  `acceptOrigin` SHALL detect Windows (`process.platform === 'win32'`)
  and fall back to `fs.unlinkSync(current); fs.renameSync(origin,
  current)`. Document the non-atomic fallback in code comments. CI
  doesn't cover Windows today, but the contributor base is macOS/
  Linux-heavy, so this is documented technical debt not blocking
  release.

- **Risk:** A directory pathspec on a large monorepo could discover
  thousands of `.origin` files and chew memory listing them all.
  **Mitigation:** `discoverOrigins` streams matches via
  `fs.readdirSync` recursion; for `--json` output we buffer the full
  list (acceptable, JSON consumers expect a complete array). For
  bulk actions we iterate one file at a time. Realistic project
  sizes (Aurora modules in `blueprint/`) are small (~hundreds of files
  worst case), well within memory.

- **Trade-off:** Adding the `diff` npm package is a new direct
  dependency. ~14KB minified. Acceptable for the cross-platform
  guarantee it buys.

- **Trade-off:** Six new oclif command files is a non-trivial surface
  area. Mitigation: each file is ~30–60 lines (parse args, call
  domain function, format output, exit). The hard logic stays
  testable in the domain layer.

## Migration Plan

1. Implement the domain layer (`src/origin/domain/`) and unit tests
   first. The domain functions can be developed and tested without
   touching any oclif code.
2. Add the six command files. Each one is a thin shell over the
   domain. Smoke each with `./bin/dev.js origin <verb> --help`.
3. Modify `src/commands/generate/index.ts`: remove `--no-review`
   flag, remove `reviewOverwrites` import, remove the call, add the
   closing-hint log.
4. Delete `src/generator/engine/review-overwrites.ts` after confirming
   nothing else imports it.
5. Update `README.md` and run `pnpm prepack` to regenerate docs.
6. Add the `CHANGELOG.md` Unreleased entry flagging the breaking
   `--no-review` removal and the new `origin` topic.
7. Verify end-to-end: `pnpm lint`, `pnpm test`, manual smoke of every
   new command, manual smoke of `generate` (no prompt, hint logged),
   manual smoke of `origin review` (full interactive walk-through).

**Rollback:** revert the commit. Because `generate` no longer calls
`reviewOverwrites`, a partial rollback (keep `origin` commands, revert
the `generate` modification) is also viable if a problem surfaces.

## Open Questions

_None at this time. Resolved during exploration: pathspec semantic
(file or directory, no `--all`); diff engine (npm `diff` package);
idempotency on missing `.origin` (silent no-op); preservation of
interactive UX (via `origin review` opt-in subcommand)._
