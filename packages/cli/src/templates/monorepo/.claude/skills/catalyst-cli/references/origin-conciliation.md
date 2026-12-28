# Origin reconciliation — three-way merge algorithm

This document goes deep on what `SKILL.md` summarizes: when `catalyst generate` leaves `.origin` files behind, the AI agent must reconcile three potential authors of the divergent content. Read this before acting on `.origin` files in any non-trivial regen.

---

## Mental model

After a regen with `--force` (or after any regen that ran on a file with a hash mismatch), the filesystem looks like this:

```
<file>                  ← current content on disk. Untouched by this regen.
                          Was authored by some combination of:
                          (a) a previous codegen run
                          (b) a human developer
                          (c) you, the AI, this session

<file>.origin.<ext>     ← what catalyst proposes to write now. Already merged
                          with the user's preservation-region bodies from
                          <file>, but the skeleton is the new template output.
```

Your job is to decide which version wins, hunk by hunk. Two questions decide it, in this order: does the hunk exist *because of* the change you are making (relevance), and only then, who wrote it (authorship).

### Why `.origin` exists at all

The codegen tracks, per file, a `skeleton hash` in the lockfile (`<bc>.<module>.<scope>.lock.json`). The skeleton is the file content with preservation regions stripped out. On every regen:

1. The current skeleton hash on disk is computed.
2. If it matches the stored hash → the file is regenerated transparently (preservation regions preserved; skeleton replaced; new skeleton hash stored). No `.origin`.
3. If it does NOT match → someone edited the file outside the preservation regions. The codegen does **not** touch `<file>`; it writes the proposal to `<file>.origin.<ext>` and lets you reconcile.

So the existence of a `.origin` file is a signal: **the skeleton of this file diverged from what the codegen thinks it produced**. Something happened outside the safe preservation regions.

---

## Who wrote what — the three authors

| Author | Typical signature | How to detect |
|---|---|---|
| **Codegen** (previous run) | Boilerplate, type imports, module scaffolding, signal API shells, exported class declarations, route resolver shape | These are the parts that match the surrounding code style and pattern. They tend to live on the "skeleton" side. |
| **User** (human developer) | Business logic, custom validators, domain-specific labels, integration code, comments that explain *why* not *what*, anything inside `AURORA:*-START/END` markers | `git log -p <file>` shows the developer's commits. `git blame <file>` attributes lines. |
| **AI session** (you, now) | Anything that landed in `<file>` during this conversation, before the regen ran | Check the conversation history. Also: `git diff HEAD <file>` — if the file is modified but not committed and the diff aligns with what you wrote, it is yours. |

The three are not always cleanly separable. A user might have edited code that the AI wrote earlier; the AI might have refactored code originally produced by the codegen. The point of the analysis is not to assign blame — it is to decide which version is the *better starting point* for the file going forward.

---

## The reconciliation algorithm

For each `.origin` file:

### Step 1 — Categorize the divergence on TWO axes

Run `catalyst origin diff <path>` and read the unified patch end-to-end. Tag each hunk twice.

**Axis 1 — who wrote it:**

- **(C) Codegen-style** — looks like template output: imports, type annotations, scaffolding boilerplate, new shape introduced because the template evolved.
- **(U) User-custom** — looks like hand-written domain logic, custom labels, business rule code, comments authored by a human.
- **(A) AI-this-session** — recognise content you wrote during this conversation.
- **(?) Unknown** — cannot tell.

**Axis 2 — does it belong to the change you are making?**

- **(R) Relevant** — this hunk exists *because of* the YAML edit or the task that triggered this regen. A renamed property, a field leaving the write contract, a new payload type.
- **(D) Drift** — template evolution unrelated to your change. It rode along because the template moved since this file was last generated.

**The second axis is not optional, and it is the one that bites.** A hunk can be pure codegen,
carry zero user code, and still be wrong to adopt: it changes behaviour you did not ask to change,
in a file you only opened to rename a field. Apply ONLY the lines that belong to the change in
progress; leave everything else exactly as it is.

### Step 2 — Apply the decision matrix

Read authorship DOWN and relevance ACROSS. Relevance decides first: drift never enters as a
rider on your change, whoever wrote it — what to do with it instead is the next section.

The axes are per hunk; the verbs (`accept`/`reject`) are per file. Bridge them like this: the
**(R) column applies only when EVERY hunk in the file is relevant**. One single drift hunk sends
the whole file to the (D) column — which is exactly the common case: on 2026-08-24 the `create` service
carried the wanted `payload-types` import AND the barrel rewrite in the same file.

| Authorship | (R) Every hunk relevant | (D) Any drift present |
|---|---|---|
| All (C) | `catalyst origin accept <path>` — the proposal *is* your change | **`reject`, or hand-apply only the relevant lines.** Do NOT adopt outright. |
| All (U) | `reject` — user code the new template would clobber; keep current | `reject` |
| All (A) | Inside a preservation region present in the proposal → `accept` (the merge already preserved it). Outside, and the template overlaps → Step 3. No longer needed → `reject`. | `reject` |
| Mix of (C) and (U) | Step 3, taking only the relevant (C) hunks | `reject` |
| Mix of (C) and (A) | Step 3. You know what you wrote, so re-applying is feasible. | `reject` |
| Mix of (U) and (A) | Step 3 | `reject` |
| Contains any (?) | **Stop. Ask the user.** Do not guess. | Same: stop and ask. |

> **Why the (D) column exists — measured, 2026-08-24.** Regenerating
> `production-planning/production-order-position` after making four fields `readonly` produced 45
> `.origin` files. Twenty-seven of them were all-(C) with no user code, so the old single-axis
> matrix said "adopt outright", and `catalyst origin accept backend/` did exactly that. Alongside
> the wanted change (three `payload-types` imports) it adopted a rewrite of every intra-module
> import from the leaf file to the module's own barrel. That closed a require cycle, left the
> repository `undefined` in `design:paramtypes`, and broke NestJS DI at boot:
> `Nest can't resolve dependencies of the …Service (?)`. `tsc` compiled it clean — the failure was
> runtime only. Under the (D) column those hunks are rejected and the incident does not happen.

### Step 3 — The three-way merge

**Try the cheap path first.** In most mixed files the relevant (C) hunks are a handful of lines —
a renamed property, an import, a type. Then the whole procedure is:

```
1. catalyst origin reject <path>        # keep the current file
2. Hand-apply ONLY the relevant lines   # Edit the current file
3. Verify (typecheck or the module's test)
```

No stash, no adoption, nothing to unwind. Prefer this whenever you can enumerate the relevant
lines. It is also the only path that keeps drift out by construction.

**Reach for the swap only when the proposal restructures the file** — the template moved the
scaffolding around and hand-applying would mean rewriting most of it:

```
1. Save what you have:
     git stash push <path>         # or commit to a wip branch

2. Adopt the codegen proposal:
     catalyst origin accept <path>
     # <file>.origin.<ext> is renamed over <file>

3. Re-apply the saved hunks on top of the new scaffolding:
     git stash pop                  # or git checkout wip-branch -- <path>
     # resolve conflicts manually

4. Verify the result:
     - The user/AI hunks are preserved
     - The RELEVANT codegen changes are present
     - The drift you did not want is NOT present — re-read the diff vs HEAD
     - The file compiles (run the typecheck or test for the touched module)
```

Step 4's third bullet is the one people skip. Adopting the proposal imports its drift too; the
stash only protects the hunks git knows about.

If the merge produces conflicts you cannot confidently resolve, stop and ask the user. A bad
three-way merge is worse than a missed template improvement — the latter is recoverable on the
next regen, the former destroys work.

### Step 4 — Give the rejected drift a destination

Rejecting drift is not free: the file's skeleton stays diverged from the template, so **the same
`.origin` reappears on every future regen**, forever. "Reject" parks the drift; it does not
resolve it. Triage it once, into one of three destinations:

| The drift is… | Destination |
|---|---|
| A genuine improvement (e.g. the `throw error` added to the repository catch blocks, 2026-08-24 — kept, and correct to keep) | Adopt it **deliberately**: align the block with the proposal, verify it, and give it its own commit when it is substantial (two obvious lines need no ceremony). The rule was never "improvements are forbidden"; it is "nothing rides along unseen". |
| Actively harmful (e.g. the own-barrel imports that broke NestJS DI at boot — fixed in the templates on 2026-08-25) | That is a **template bug**, not a reconciliation problem. Rejecting it here cures this module only — the next `generate` emits it again, in every module. File it against `packages/cli` — fix it there, in any session; a dispatched fix gets its PR marked for human review (`HUMAN_REVIEW_PATHS` in `scripts/backlog/guards.ts`). |
| Unclear | Reject and move on, knowing the `.origin` will recur. Recurrence is the cost of an unresolved divergence, not a malfunction. |

**A fourth case the table above does not fit: a BC-scoped file re-proposing on EVERY module's
regen, not just this one's.** Measured during `add-tenant-scope-decorators` (2026-09):
regenerating `business-partner-portal/partner-contact` produced an `.origin` for
`business-partner-portal.seeder.ts` proposing to drop its `TOOLS_KEY_VALUE_SEEDER` injection and
`keyValueSeeder.seedAll(...)` call — content with nothing to do with tenant scoping. Rejected, and
correctly so: seeding that BC's key-value config is real, wanted behavior. But this file lives at
the BOUNDED-CONTEXT root (`<bc>.seeder.ts`), not under a module subdirectory — the generator
regenerates it as a side effect of regenerating ANY module in the BC, so **the identical `.origin`
will reappear the next time ANY OTHER module in `business-partner-portal` regenerates**, forever,
regardless of what that regen is actually about. The "tell" that distinguishes this from ordinary
per-module drift: check whether the diverging file sits at the BC root (`<bc>.seeder.ts`,
`<bc>.module.ts`, `<bc>.relations.ts`) rather than under `<bc>/<module>/`. If it does, do not read
its recurrence as a sign the reconciliation was wrong the first time — reject it again, every time,
until the seeder's own content changes for a real reason.

---

## Session-aware merge — when YOU wrote some of the divergence

This is the case the original CLAUDE.md emphasises and the easiest one to get wrong.

If the AI made changes to a file during the current conversation and then regenerated the module, the regen's `.origin` will contain the new template proposal **without** the AI's session edits. The AI has perfect knowledge of what it wrote this session — it can see the conversation. So:

1. **Inventory**: list the files you (the AI) touched this session. `git status --short` shows everything modified vs HEAD; cross-reference with the messages where you used `Edit`/`Write`.
2. **For each `.origin` pair on a file you touched**:
   - Read the conversation. What was your intent in editing this file? Was it:
     - **A**: a customization that should now go into the YAML schema? → put it in the YAML, accept the `.origin`, regenerate.
     - **B**: a customization that has no YAML home (genuine business logic in a service, etc.)? → three-way merge: stash your edits, accept origin, re-apply.
     - **C**: a fix for a bug in the previous codegen output that the new template also fixes? → just `accept`. Your fix was made redundant by the template improvement.
3. **Document** in the conversation what you concluded for each file, so the user can audit.

The most common mistake: blindly running `catalyst origin accept` on a subtree after a regen, thereby erasing edits the AI itself made minutes earlier. **Never bulk-accept — in any session.** The per-hunk relevance decision needs one file at a time, whether or not you edited anything; the PostToolUse hook blocks the directory forms. Run `git status` first and treat every file individually.

---

## When to `origin ignore` instead

`catalyst origin ignore <path>` prepends an `// ignored file` (or `<!-- -->`, `# ` depending on extension) marker and deletes the `.origin`. The next regen will skip the file entirely. Use it when:

- The file has diverged so far from the codegen that there is no useful overlap left.
- The file is now wholly hand-maintained code that just happens to live where the codegen used to emit something.
- You have decided to fork this file permanently from the template.

**Do not** use `ignore` to escape from a reconciliation you found inconvenient. If the divergence is "the user changed the icon by hand", the right answer is to put the icon in the YAML and regenerate — not to ignore the file forever.

### The threshold: anchor mapping, not a similarity percentage

Align-vs-ignore is not decided by how many lines diverge. Run four tests over the CUSTOM hunks:

1. **Anchor test.** For EVERY custom hunk: can you point at the exact place in the proposal where
   its intent belongs? What transplants is the hunk's INTENT, not its text — a variable rename
   does not remove an anchor (`payload.displayName = ...` before the create call becomes
   `customer.displayName = ...` when the proposal renames `payload` to `customer`). All hunks
   anchored → align, verify, delete the `.origin`. An anchor whose mapping you cannot state with
   confidence → stop and ask; never guess.
2. **Ownership test.** Is the file still "template skeleton + custom insertions", or has it become
   "a custom program that once started from a template"? Only the second is `ignore` territory.
3. **Verification test.** Align only with a net under you: a typecheck or test that fails if the
   transplant drops or mangles a custom hunk. No net + non-trivial custom logic → write the test
   first, or ask.
4. **Schema-coupling test — the hidden cost of `ignore`.** `ignore` disconnects the file from
   template improvements AND from schema-driven changes: rename a property in the YAML and the
   ignored file keeps the old name, silently. If the file's shape still tracks the aggregate,
   `ignore` is wrong almost by definition.

Between align and ignore sits a third state the dichotomy hides: **reject and live with the
recurrence** — the file stays custom, the `.origin` returns each regen, and you keep SEEING what
the template would propose. Prefer it over `ignore` whenever the file still tracks the schema.

And before settling for any of the three, try to DISSOLVE the divergence instead of managing it:
move the custom logic into an `AURORA:*` preservation region when the template offers one (the
merge engine then carries it and the `.origin` stops appearing), extract it into a hand-written
collaborator the generated file calls, or — when the customization is expressible declaratively,
like a derived display field — file it as a generator gap: a template feature beats an eternal
hand-merge.

---

## Never run the packager while `.origin` files are pending

`packages/cli/src/templates/backend/**` is a generated **mirror** of `backend/`, produced by
`node scripts/packager/publish.mjs` and guarded by the CI gate *Check mirror <-> source drift*. It
carries the same module layout, so any module you regenerate exists there too.

**The packager copies `backend/` wholesale, untracked files included — so it copies pending
`.origin` files straight into the mirror.** Regenerating does not do this; the packager does.
Measured 2026-09-15 on T-82, as a controlled experiment on a tree carrying 26 pending `.origin`:

| Step | Changes under `packages/cli/src/templates/` |
|---|---|
| after `generate back module --name=iam/account --force` | **0** |
| after `node scripts/packager/publish.mjs` | **29** — the same 26 `.origin`, plus 3 silent rewrites |

So a reconciliation that is merely half-finished stays local and recoverable. Run the packager on
top of it and the same mess exists twice, in a tree nobody thinks to look at, and it reaches the
commit.

**The rule is an ordering rule.** Reconcile first, mirror last:

```
regenerate → reconcile every .origin → delete them → THEN run the packager
```

The packager belongs at the very end of a change, just before the pull request, where it is a
required pre-push step for any diff touching `backend/`. It is never a step inside a
reconciliation.

**If the mirror is already dirty**, do not reconcile those copies — they are build output, and the
next packager run overwrites them. Restore the whole path and let the final packager run reproduce
it:

```
git checkout -- packages/cli/src/templates/
git clean -fdq -- packages/cli/src/templates/
```

**Enumerate before you reconcile**, and never work from the list of files you expect:

```
git status --short | grep '\.origin'      # every pending .origin
git status --short | grep -v '\.origin'   # the silent rewrites: DTOs, seeds, locks
```

That second line matters: some files are rewritten with NO `.origin` beside them — in the measured
run, two DTOs and the bounded context's `seed.ts`. A `.origin`-only sweep misses them.

If your session forbids `git checkout` (a dispatched worker's does), restore each file by reading it with
`git show HEAD:<path>` and rewriting it with `Write`.

## Pitfalls

- **Invoke `origin accept|reject|ignore` as a bare command.** A dispatched worker is granted
  `Bash(catalyst:*)` and `Bash(node packages/cli/bin/run.js:*)`, and the match is on the command's
  PREFIX. Anything in front of the binary — a `\` line continuation, a `cd <dir> && `, an
  `env VAR=1` — makes the granted rule miss, and a headless worker then reads the result as a flat
  permission denial with no way forward. Measured 2026-09-15 on T-82: 9 consecutive denials of a
  command the worker is allowed, because the string began with `\` and a newline.
- **The `.origin` file already contains user preservation regions.** The codegen merges them in *before* writing `.origin`, so the proposal you see is not the raw template output. If a region's body is identical in current and origin, it is because the merge preserved it — that hunk is not a divergence the merge engine cares about.
- **`accept` is atomic on POSIX**, non-atomic on Windows (`fs.renameSync` does not overwrite there; the implementation falls back to `unlink` + `rename`). If you are on Windows and the host crashes mid-`accept`, the current file may be missing for a millisecond. Acceptable; documented.
- **A `noop` from `accept`/`reject`/`ignore` is not an error**, it means there was no `.origin` at the path (idempotent). If you expected one and got `noop`, the file was already reconciled or never had divergence.
- **`origin review` (interactive) and `origin <verb>` call the same domain functions.** A bug fix in one applies to both. They are not parallel implementations.
- **A pending `.origin.graphql` breaks GraphQL type generation.** The NestJS type loader globs the
  schema directory and reads the `.origin.graphql` as a second, duplicate schema, so
  `pnpm back:graphql:types` fails with a merge error from `@graphql-tools/merge` that names the
  duplicated type, not the `.origin` file. `catalyst generate` prints only
  `Warning: GraphQL type generation failed`. Reconcile the `.graphql` origins first, then re-run
  the type generation by hand. Verified 2026-08-24.

---

## Worst-case escape hatch

If a reconciliation goes wrong and you are not sure what state the filesystem is in:

```
git status --short                     # see what is modified vs HEAD
git diff <file>                        # see what changed
git checkout <file>                    # discard all changes, return to HEAD
catalyst generate <scope> module --name=<bc>/<module>   # regenerate from scratch
```

`git` is the safety net. The `.origin` files are not tracked (unless you committed them by mistake — clean them out: `find . -name '*.origin.*' -delete` is brute but effective).
