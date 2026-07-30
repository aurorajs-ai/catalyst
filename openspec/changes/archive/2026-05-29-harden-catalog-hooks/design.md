## Context

The three catalog hooks (`architecture-checkpoint.ts`, `harness-rules-content-guard.ts`, `inject-prompt-context.ts`) are committed and active. A flow review found four pieces of debt. This design pins the approach for each, with the load-bearing decision being ITEM 1 (reframe vs gate) and the mechanism for ITEM 2 (combined message). ITEMs 3 and 4 are low-risk hardening.

Relevant existing structure:
- `architecture-checkpoint.ts`: structural gate, blocks first Write to a NEW file under `@(api|app|aurora|bridges)`, caches the path (`:111`) then `exit(2)` (`:126`); already resolves governing HR ids via `resolveGoverningHrIds` (`:139`, fully wrapped to return `[]` on any error).
- `harness-rules-content-guard.ts`: blocks content matching a governing rule's `detect.pattern`; `activeDetect()` filters active rules with a usable `detect`.
- Shared runtime `scripts/_catalog-runtime/`: `loadCatalogIndex` (failsafe, never throws), `rulesByPath`, `toRepoRelative`, `findRepoRoot`.

## Goals / Non-Goals

**Goals:**
- Make the checkpoint's documented behavior match its real behavior (honesty).
- Collapse the overlap double-block into a single combined message.
- Remove the latent relative-path inconsistency in the checkpoint.
- Make a missing HR index visible without changing the failsafe direction.

**Non-Goals:**
- A real verification gate for the checkpoint (rejected — see Decision 1).
- Any new blocking condition in any hook.
- Touching the content-guard's own block path (ITEM 2 lives in the checkpoint).
- S4/S5 work.

## Decisions

### Decision 1 — ITEM 1: reframe the checkpoint as a nudge, do NOT make it a gate

**Chosen:** correct the docstring/comments of `architecture-checkpoint.ts` to describe the actual semantics — a one-time nudge per path per session (the cache is populated at first block, so a retry to the same path proceeds). Remove the "until the model has verified" gate language.

**Why not a real gate:** enforcing "verified before retry" needs a verification signal between attempts (e.g. detecting the skill file was Read, or requiring an acknowledgment sentinel). That is significant machinery for a guard whose value is precisely to *interrupt once and let the model proceed with the structural context in hand*. The nudge behavior is the right design; only the label was wrong. A gate would also fight the block-once cache that exists specifically to avoid nagging.

**Alternative considered:** make it a gate (reject — disproportionate effort, dubious value, conflicts with the dedup cache).

### Decision 2 — ITEM 2: the checkpoint surfaces content violations in its first message

**Chosen:** in `architecture-checkpoint.ts`, after it resolves governing rules for the target path (it already does this for HR ids), also check whether the to-be-written `tool_input.content` contains the `detect.pattern` of any governing active rule (reuse the content-guard's `activeDetect` filter logic / the shared runtime). When it does, the checkpoint's FIRST block message includes that content objection alongside the structural/HR-id section — so the model sees "new file in territory X AND it contains HR-ACL-001's forbidden pattern" in one shot.

**Critical constraint:** this changes only the MESSAGE, never the decision. The checkpoint's `exit(2)` remains governed solely by its structural gate (new file under a watched path). If the structural gate would not fire, nothing changes — the content-guard still independently blocks on its own matcher. The content check here is wrapped like the HR-id lookup (any error → omit the content section), preserving the failsafe.

**Why the checkpoint and not the content-guard:** the checkpoint is the one that fires FIRST on a new file (it caches the path), so it is the natural place to pre-warn about the content the model is about to write. The content-guard stays as the independent enforcement for Edit/MultiEdit and for paths the checkpoint doesn't watch. We do NOT make the two hooks share state or ordering — the checkpoint just reads the same index/pattern the content-guard would.

**Residual:** on the rare path where the structural gate is bypassed (cached) on retry, the content-guard still blocks — that's correct (the cast still needs fixing). The combined first message means the model already knows to fix the cast before that second block, collapsing the common case to one round.

### Decision 3 — ITEM 3: absolutize `file_path` before `existsSync`

**Chosen:** resolve `file_path` against the repo root (via `findRepoRoot`, already imported) before the `existsSync` new-vs-existing check, mirroring the relativization the same file already does for the HR lookup. If `file_path` is already absolute (today's case), this is a no-op; if a relative path is ever passed, it is resolved correctly. One-line robustness, no observable change today.

### Decision 4 — ITEM 4: a non-blocking missing-index note

**Chosen:** when a hook finds the HR index absent, emit a one-line note to stderr ("HR index missing — run `pnpm hr:generate` …") WITHOUT changing its exit code. Placement: the `inject-prompt-context.ts` (UserPromptSubmit) hook is the best single emitter — it runs once per prompt (not per tool call, so no spam), and stderr from it surfaces as a non-blocking notice. The PreToolUse hooks keep silent-degrade to avoid firing the note on every Write. The note fires at most once per prompt and only when the index is genuinely missing (not when it is present-but-empty).

**Why not SessionStart:** a SessionStart emitter would fire once and scroll away; the prompt-time emitter re-surfaces it whenever the user is actually about to do work, which is when it matters.

## Risks / Trade-offs

- **[Risk] ITEM 2 content check throws and suppresses the structural block** → **Mitigation:** wrap the content check exactly like `resolveGoverningHrIds` (try/catch → no content section); the structural `exit(2)` is emitted regardless.
- **[Risk] ITEM 4 note becomes spam** → **Mitigation:** emit only from the per-prompt hook, only when the index is truly absent; never from the per-tool-call hooks.
- **[Risk] Any of the edits regress the failsafe** → **Mitigation:** tasks re-run the exact degraded-input triggers (missing index, malformed byPath entry, corrupt JSON) and confirm exit 0 / structural exit 2 unchanged.
- **[Trade-off] ITEM 1 stays a nudge** — a determined model can still retry-bypass the structural interrupt. Accepted: the value is the one-time context injection, not hard prevention; the content-guard and `pnpm hr:check` are the real enforcement for the mechanical rule.

## Migration Plan

Additive/honesty edits to existing hooks; no data migration, no new dependency. Rollback = revert the commit; the hooks return to their prior (committed) behavior. BR untouched.

## Open Questions

None blocking. If a second content-detectable rule is ever added, ITEM 2's content check already iterates governing rules generically (no per-rule code), so it scales without change.
