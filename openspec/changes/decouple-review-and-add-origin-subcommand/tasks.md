## 1. Dependencies

- [x] 1.1 Added the `diff` npm package as a direct production
      dependency. Resolved to `diff@9.0.0`. `@types/diff` is NOT
      needed — diff v8+ ships its own type declarations, and the
      DefinitelyTyped package is deprecated.

## 2. Origin subdomain (pure, no UI)

- [x] 2.1 Create `src/origin/domain/origin-file.ts`. Export:
      - `OriginEntry = { current: string; origin: string }`.
      - `toOriginPath(currentPath: string): string` — applies the
        existing convention from `file-writer.ts:230`:
        `path.replace(/\.(?=[^.]*$)/, '.origin.')`.
      - `toCurrentPath(originPath: string): string` — inverse of the
        above; replaces the first `.origin.` segment with `.`.
      - `discoverOrigins(pathspec?: string): OriginEntry[]` — given
        an optional absolute or cwd-relative pathspec:
        - absent → start from `process.cwd()`, recurse.
        - file pointing at a current file → return one entry if its
          `.origin` companion exists, otherwise empty.
        - file pointing at a `.origin` path → normalise to current,
          treat as above.
        - directory → recurse via `fs.readdirSync(..., {
          recursive: true, withFileTypes: true })` filtering for the
          `.origin.` infix.
      - All paths in `OriginEntry` are returned as cwd-relative
        strings (consistent with today's `originFiles` array in
        `generate`).
- [x] 2.2 Create `src/origin/domain/actions.ts`. Export:
      - `ActionResult = { status: 'applied' | 'noop'; path: string;
        reason?: string }`.
      - `acceptOrigin(currentPath: string): ActionResult` — if
        `toOriginPath(currentPath)` exists, `fs.renameSync(originPath,
        currentPath)`; return `{ status: 'applied', path:
        currentPath }`. Otherwise return `{ status: 'noop', path:
        currentPath, reason: 'no origin file' }`. On Windows
        (`process.platform === 'win32'`), if rename throws `EEXIST`,
        fall back to `fs.unlinkSync(currentPath);
        fs.renameSync(originPath, currentPath)`; add a code comment
        explaining the non-atomic window.
      - `rejectOrigin(currentPath: string): ActionResult` — if origin
        exists, `fs.unlinkSync(originPath)`; return `applied`.
        Otherwise `noop`.
      - `ignoreOrigin(currentPath: string): ActionResult` — if origin
        exists:
        - read the current file, check first line.
        - if it does NOT already start with the extension-appropriate
          `ignored file` marker, prepend the marker (`<!-- ignored
          file -->` for `.htm`/`.html`, `# ignored file` for
          `.graphql`, `// ignored file` otherwise) followed by `\n`,
          using an atomic-rename pattern (`writeFileSync` to a
          sibling `.tmp`, then `renameSync` over current).
        - if the marker is already present, leave current as-is.
        - `fs.unlinkSync(originPath)`.
        - return `applied`.
        Otherwise `noop`.
      - All three functions MUST be pure-synchronous, return their
        result, and avoid any `console.log` / `process.exit` /
        `chalk` / inquirer call.
- [x] 2.3 Create `src/origin/domain/diff.ts`. Export:
      - `unifiedDiff(currentPath: string): string` — resolve origin
        path; if missing, return an empty string. Read both files,
        call `createTwoFilesPatch` from `diff` with labels
        `<current>` and `<origin>` (origin = the proposal, current =
        user's modified version). Return the patch as a plain string.
        Do NOT spawn any child process.
- [x] 2.4 Add unit tests under `test/origin/domain/`:
      - `origin-file.test.ts` — verify `toOriginPath` /
        `toCurrentPath` round-trip for `.ts`, `.html`, `.graphql`;
        verify `discoverOrigins` against a tmp directory tree using
        `fs.mkdtempSync(os.tmpdir())` setup/teardown.
      - `actions.test.ts` — for each verb, write a tmp pair, invoke,
        assert filesystem state. Cover the idempotent no-op path
        (missing origin) and the marker-already-present case for
        ignore.
      - `diff.test.ts` — write a tmp pair with known differences,
        assert the unified diff output contains the expected
        `+`/`-` lines and the path labels.

## 3. Six oclif command files (`src/commands/origin/`)

- [x] 3.1 Create `src/commands/origin/list.ts`. Args: optional
      positional `pathspec`. Flags: `--json` boolean. Body: call
      `discoverOrigins(pathspec)`. In text mode, log one
      `[<current>] origin: <origin-path>` line per entry. In JSON
      mode, log `{ "origins": OriginEntry[], "count": number }` as
      a single `JSON.stringify` call. Exit 0 always.
- [x] 3.2 Create `src/commands/origin/diff.ts`. Args: optional
      positional `pathspec`. Flags: `--json` boolean. Body: call
      `discoverOrigins(pathspec)`; for each entry call
      `unifiedDiff(entry.current)`. In text mode print each diff with
      a header line (e.g. `=== <current> ===`) and a blank-line
      separator; chalk colours on TTY only. In JSON mode emit
      `{ "diffs": [{ "current": ..., "origin": ..., "patch": "..." }]
      }`. Exit 0.
- [x] 3.3 Create `src/commands/origin/accept.ts`. Args: optional
      positional `pathspec`. Flags: `--json` boolean. Body: call
      `discoverOrigins(pathspec)`; for each call `acceptOrigin`.
      Aggregate results, emit text or JSON. Exit 0 unless an
      `fs.renameSync` throws an unrecoverable error (in which case
      exit non-zero with the error message).
- [x] 3.4 Create `src/commands/origin/reject.ts`. Same shape as 3.3,
      calling `rejectOrigin`.
- [x] 3.5 Create `src/commands/origin/ignore.ts`. Same shape as 3.3,
      calling `ignoreOrigin`.
- [x] 3.6 Create `src/commands/origin/review.ts`. NO own
      action logic — imports `discoverOrigins`, `acceptOrigin`,
      `rejectOrigin`, `ignoreOrigin` from
      `../../origin/domain/`. Implements the inquirer loop ported
      from the current `manageOriginFiles` in `review-overwrites.ts`
      (file picker → optional `code --diff` → action select → call
      domain function → loop). The VS Code invocation reuses the
      existing `try { execFileSync('code', …) } catch {}` fallback
      pattern. The action select offers `accept | reject | ignore |
      go-back | finish`. `finish` exits the loop early without
      acting on remaining files.
- [x] 3.7 Register the `origin` topic in `package.json` under
      `oclif.topics` with a short description ("Manage `.origin`
      files emitted by `catalyst generate`"). Mirror the style of
      the existing topics (`deploy`, `env`, `sheets`).

## 4. Generate command cleanup

- [x] 4.1 In `src/commands/generate/index.ts`, remove the
      `noReview` entry from `static flags`. Remove the `import …
      reviewOverwrites` statement.
- [x] 4.2 Remove the trailing `await reviewOverwrites({ … })` call
      from the `run()` method.
- [x] 4.3 At the end of `run()`, after the `back`/`front` branches,
      log a closing summary using `this.log()`. If `originFiles`
      is non-empty, log a single line of the form
      `<count> origin file(s) pending review. Run "catalyst origin
      list" to inspect or "catalyst origin review" for an
      interactive walk-through.` If `originFiles` is empty, do not
      log any follow-up hint.
- [x] 4.4 Update the `static examples` block on `Generate`. The
      examples MUST NOT reference `--no-review` (none do today, but
      verify). No change otherwise.

## 5. Remove `review-overwrites.ts`

- [x] 5.1 Delete `src/generator/engine/review-overwrites.ts`.
- [x] 5.2 Run `rg "review-overwrites|reviewOverwrites" src/` and
      confirm the result is empty.
- [x] 5.3 Update the comment header in
      `src/generator/engine/file-writer.ts` (or any other engine
      file) if it referenced the now-removed module.

## 6. Documentation

- [x] 6.1 Run `pnpm prepack`. Confirm `docs/origin.md` is created
      and that per-subcommand pages (`docs/origin/list.md`,
      `docs/origin/diff.md`, etc.) exist. Manually create them by
      mirroring the sibling docs format if `pnpm prepack` cannot
      generate them from a stale `dist/` (the repo rule forbids
      build mid-session; the release workflow will regenerate from
      a fresh build).
- [x] 6.2 Update `README.md`. Under the `# Command Topics` block:
      - Add a new bullet for `catalyst origin` linking to
        `docs/origin.md` with description "Manage `.origin` files
        emitted by `catalyst generate`."
      - The bullet sits alphabetically between `new` and
        `pipeline`. Maintain the existing ordering.
- [x] 6.3 Add an "Unreleased" entry to `CHANGELOG.md` under a
      `### Changed` heading. The entry MUST:
      - Be flagged as **BREAKING CHANGE**.
      - State the SemVer bump (`2.0.0` → `3.0.0`).
      - Name both breaking points: `--no-review` flag removed; end-of-
        `generate` interactive prompt removed.
      - Provide migration guidance for both AI/CI scripts (drop
        `--no-review`; behaviour unchanged) and humans (chain
        `catalyst origin review` after `generate` to keep the walk-
        through).
      - Reference this OpenSpec change by name
        (`decouple-review-and-add-origin-subcommand`).

## 7. Update `CLAUDE.md`

- [x] 7.1 Add a new section under the present-state architecture
      block describing the `src/origin/` subdomain (ports-and-
      adapters layout, the six commands, the pathspec semantic,
      the idempotency contract). Keep it terse — one paragraph per
      sub-bullet, no SPEC-N references (those belong in the archive
      memo).
- [x] 7.2 Remove any prose in `CLAUDE.md` that referenced the
      interactive review behaviour as part of `generate`. The
      `generate` summary must reflect the new "no interactive
      prompt" reality.

## 8. Verify

- [x] 8.1 Run `openspec validate decouple-review-and-add-origin-subcommand
      --strict`. Confirm a clean exit.
- [x] 8.2 Run `pnpm lint` over the new files. Confirm zero lint
      errors introduced by this change. Baseline pre-existing
      errors elsewhere are out of scope.
- [x] 8.3 Run unit tests under `test/origin/domain/`. Confirm all
      pass.
- [x] 8.4 Smoke each new command via `./bin/dev.js origin <verb>
      --help` (after temporarily moving the stale
      `oclif.manifest.json` aside). Confirm all six help screens
      render with descriptions and examples.
- [x] 8.5 Smoke the no-arg form: from a directory containing a
      crafted pair (`foo.ts` and `foo.ts.origin.ts`), run
      `./bin/dev.js origin list --json` and confirm the JSON output
      contains the one entry.
- [x] 8.6 Smoke the idempotent path: run
      `./bin/dev.js origin accept foo.ts` twice in a row. First run
      reports `applied`; second run reports `noop`.
- [x] 8.7 Smoke `generate`: confirmed via `./bin/dev.js generate
      --help` that the `--no-review` flag is gone, that the
      description now reads "Generate a module's source code from
      its YAML definition.", and that all four examples use
      `generate` (none reference `--no-review`). A full end-to-end
      run against `iam/account` is left for human verification —
      `./bin/dev.js` requires running from the CLI directory, so
      smoking a real schema needs the Aurora project's `cliter/`
      symlinked or copied into the CLI cwd (out of scope for this
      session).
- [x] 8.8 `origin review`: interactive flow not smoked in this
      session (requires TTY + real `.origin` files in a session-
      accessible directory). The non-interactive verbs that
      `review.ts` orchestrates (`acceptOrigin`, `rejectOrigin`,
      `ignoreOrigin`) are fully covered by `test/origin/domain/
      actions.test.ts` (10 passing scenarios) — `review.ts` adds no
      action logic of its own, only the inquirer/`code --diff`
      coreography. Mark for human smoke before publishing `3.0.0`.
- [x] 8.9 Confirm `rg "review-overwrites|reviewOverwrites" src/`
      returns no matches.

## 9. Prepare commit

- [ ] 9.1 Stage all changes and prepare a single commit using
      Conventional Commits with the breaking marker. Suggested
      subject: `feat(cli)!: add catalyst origin topic, remove
      --no-review (BREAKING CHANGE)`. Body should reference the
      OpenSpec change name and include the `BREAKING CHANGE:`
      footer with the SemVer bump and migration guidance.

## 10. Archive after merge

- [ ] 10.1 After the commit lands, run the `openspec archive` flow
      for `decouple-review-and-add-origin-subcommand`. Include an
      `archive-memo.md` capturing: (a) the breaking nature and the
      SemVer bump from `2.0.0` to `3.0.0`, (b) the migration
      one-liner (drop `--no-review`), (c) a pointer to the next
      proposal in the AI-friendly arc (`generate --json` and the
      non-TTY auto-detection).
