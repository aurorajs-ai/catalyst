# `contracts`

Cross-side **contract tests**: static checks that two or more artefacts which must agree — living
in different packages, different languages, or on different sides of a boundary — actually do.

Runner: `pnpm test:contracts` (`node --import tsx --test "scripts/contracts/**/*.test.ts"`), wired
into `.github/workflows/tooling-tests.yml`.

## Why the category exists

Nothing else in the repo can make this kind of check:

| Existing mechanism | What it compares | Why it cannot do this |
| --- | --- | --- |
| ESLint (`boundaries`) | Import/dependency constraints | Does not run on `frontend/` at all in this repo, and cannot reason about JSON catalogs |
| `framework-boundary.test.ts` | That an ESLint rule is really wired | A meta-test about enforcement, not about two artefacts |
| `cli-template-drift-check` | Generated mirror vs. its source | Generated-vs-source only, not two hand-written artefacts |
| `schema-drift-check` | Drizzle snapshot vs. `*.schema.ts` | Same shape: generated vs. source |
| `business-rules-check`, `test:catalog` | One catalog's internal shape | Validates a single artefact from the inside |

The failure class these tests catch is the dangerous one: **each side's own suite is
self-confirming**. The backend spec asserts its error class throws the literal the spec itself
declares; the frontend spec asserts its catalog resolves the keys the catalog itself contains. Both
stay green while the two disagree, and the user sees a raw key — or `undefined`.

## What belongs here

A test belongs in this directory only if it meets **all four** conditions:

1. It compares **two or more** artefacts that must agree and live in different places.
2. **Neither side can validate the other from within its own test runner.** This is the decisive
   filter: if the backend's Jest suite (or the frontend's) could make the assertion meaningfully,
   the test belongs there instead.
3. The check is **static** — it reads files. No application boot, no database, no network. This
   keeps the directory cheap (the whole suite runs in tens of milliseconds); anything that needs a
   running system announces itself by its own runtime.
4. The failure it catches is **silent**: the code compiles, both sides' suites pass, and the defect
   surfaces only at runtime or in the UI.

## What does NOT belong here

Route it by the failure you are trying to catch:

| Situation | Goes to |
| --- | --- |
| Only one artefact is involved | A unit test in that artefact's own suite |
| It needs the application running | An e2e spec under `backend/test/acceptance/<bc>/` |
| The compiler could catch it | Make it a **type**, not a test |
| ESLint could catch it | An ESLint rule (the repo already uses `boundaries`) |
| It is about file placement or structure | A harness rule plus its validator |
| It compares generated output against its source | A drift check in CI |

Do not turn this directory into a home for "cross-cutting things". A test that fails condition 2
almost always belongs to one of the two sides it spans.

## Contents

- `impersonation-i18n.test.ts` — the eight `Impersonation*Error` classes under
  `backend/src/@app/o-auth/flows/domain/errors/` each throw
  `translation: 'navigation.Impersonation.Errors.<Name>'`; the matching keys live in
  `frontend/public/i18n/navigation/{en,es}.json`. Checks both directions: every thrown key resolves
  in both catalogs, and every catalog key is thrown by some class (an orphan key is dead copy). The
  count is pinned at eight on all three sides, so a ninth error without its copy fails.
- `iam-self-service-i18n.test.ts` — the seven `iam.error.*` keys the account self-service operations
  send (`wrongCurrentPassword`, the four `avatar*` photo refusals, `uniqueEmail`, `uniqueUsername`)
  resolve in `frontend/public/i18n/iam/{en,es}.json` and `backend/src/i18n/{en,es}/iam.json`, each is
  thrown by a non-spec file under `backend/src/@app/iam`, and the frontend text interpolates the same
  params (`{{ name }}`) as the backend text (`{name}`).
- `tools-agent-error-i18n.test.ts` — every `agent*` error of
  `backend/src/@app/tools/agent/domain/tools-agent-errors.function.ts` has its
  `tools.error.<key>` text in `frontend/public/i18n/tools/{en,es}.json`, and each text interpolates
  exactly the `params` the backend sends.
- `openspec-spec-headers.test.ts` — every `openspec/specs/<capability>/spec.md` carries the two
  top-level sections the `openspec validate` CLI requires, `## Purpose` and `## Requirements`. The
  `openspec` CLI is a global install (`pnpm add -g @fission-ai/openspec`), not a project dependency,
  so no workflow here can run `openspec validate --all` itself — this static header check is the
  only automated guard against a spec regressing on either section.

## CI path filter — read this before adding a test

`tooling-tests.yml` runs on a `paths` filter. A contract suite must run when the files it **guards**
change, not only when the suite itself changes — otherwise the one pull request that breaks the
contract is the one that never runs it. When you add a test here, add its guarded paths to that
workflow's filter (`impersonation-i18n.test.ts` contributes
`backend/src/@app/o-auth/flows/domain/errors/**` and `frontend/public/i18n/navigation/**`).

## Packaging

`test:contracts` is monorepo-only: these tests pin THIS repo's specific artefacts and are not
reusable by a scaffolded app. `editPackageJson()` in `scripts/packager/monorepo.mjs` deletes the
script from the emitted `package.json`, and `MONOREPO_ONLY_SCRIPTS` in `monorepo.test.mjs` lists it
alongside `test:boundary` and `test:bump-version`. A new test here needs no packaging change; a new
*script* would.
