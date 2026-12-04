# Design

## Context

See proposal.md - Why. Facts that shape the approach, measured on 2026-12-04:

- The resolver template computes one `listConfigPath` per relationship (`__module_name__.resolvers.ts.eta`, `relMeta`). It knows "same BC" and "other BC", but not "same module". For `iam/tenant.parentId` it emits `../../tenant/data-access`, which is the resolver's own barrel: `data-access/index.ts` re-exports `tenant.resolvers.ts`, so the file imports itself. The cycle is latent: `TENANT_LIST_CONFIG` is only read inside resolver bodies, at navigation time.
- `importManager` (`src/generator/utils/code-gen.ts`) groups imports by path and de-duplicates symbols. Two pushes of the same symbol to the same path emit one import.
- The scaffold delivers no code CI to projects (`templates/monorepo/.github/workflows/` holds only `backlog-graph.yml`). The commit-time gate both receive is `.husky/pre-commit`, identical in the monorepo and in `templates/monorepo/`, which already runs `hr:lint-barrels` over staged `.ts` files.
- `templates/frontend/application/package.json` and `templates/monorepo/.husky/pre-commit` are packager mirror output: they are regenerated from `frontend/package.json` and `.husky/pre-commit` by `node scripts/packager/publish.mjs`, and CI (`cli-template-drift-check.yml`) fails on drift. The same applies to `templates/frontend/packages/identity/**`.

## Goals / Non-Goals

**Goals:**
- Remove the only Catalyst-owned cycle at its source, the template.
- Refuse, at commit time, any runtime cycle in `frontend/src/`, in the monorepo and in every scaffolded project.

**Non-Goals:**
- A new CI workflow, in the monorepo or in the scaffold. No incident needs a gate that cannot be bypassed with `--no-verify`.
- Backend cycles. NestJS cycles have their own documented fix (HR-BARRELS-005 case 11), and no incident asks for a check.
- Any change to the barrel strategy beyond the measured cycle.

## Decisions

**D1. Same-module branch in `relMeta`.** When the target module and BC equal the resolver's own, `listConfigPath` becomes `./<modKebab>.list-config`. That is the path the template already uses for its own list resolver, so `importManager` merges both into one import. Alternative rejected: drop the relationship import when `listEmitted` is true. It couples two unrelated gates, and the self-relationship would still be wrong when the list resolver is not emitted. Complies with HR-BARRELS-005 case 6 and HR-CODEGEN-001.

**D2. Tool: `dpdm`, pinned.** It resolves `tsconfig` path aliases, ignores type-only imports with `-T`, and analyses 2084 files in about 8 seconds. Alternatives rejected: `madge` (type-only handling depends on its detective configuration), `dependency-cruiser` (more configuration for the same answer), `eslint import/no-cycle` (slow at this size). `dpdm` enters `frontend/package.json` as an exact-version `devDependency` (4.3.0), never `npx -y`: a floating fetch is not reproducible and needs the network at commit time.

**D3. One script, whole source.** `cycles` = `dpdm --no-tree --no-warning -T --exit-code circular:1 "src/**/*.ts"`, run from `frontend/`. Measured alternative: staged files as entry points take about 3-4 seconds instead of 8, but they add argument plumbing and miss nothing new only by an argument about graph reachability. The whole-source run is simpler and gives the same answer to everyone.

**D4. Gate in the shared `pre-commit`, blocking from day one.** The hook runs `pnpm --filter aurora-front cycles` when the commit stages a `.ts` file under `frontend/src/`, and aborts on a non-zero exit. A warning-only mode is rejected: an informational exit nobody reads hides the failure (golden rule 2). After D1, Catalyst measures zero cycles, so the gate starts green.

**D5. Test strategy.**
- D1 is hand-written template logic: test-first in `packages/cli/test/codegen/frontend/resolver-list-config-import-path.test.ts`, with a self-referential fixture. Runner: `pnpm --dir packages/cli test`. The test must fail against the current template.
- D3 and D4 are configuration. They are verified by behaviour, not by a unit test: a provoked cycle in a scratch commit must be refused, and the same commit without the cycle must pass.
- The fresh-application measurement is repeated with the rebuilt CLI.

## Risks / Trade-offs

- [A project with existing cycles cannot commit frontend `.ts` changes after `catalyst upgrade`] → Intended. The release notes name the `cycles` script, and Tradichem removes its two cycles in its own T-8.
- [About 8 seconds added to a commit that stages frontend `.ts`] → Accepted. Only commits that touch `frontend/src/*.ts` pay it.
- [`git commit --no-verify` or a merge commit bypasses the hook] → Accepted. No incident came through either path; a CI step is added when one does.
