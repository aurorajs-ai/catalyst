<!--
TDD IS ACTIVE for this change (Complex tier, hand-written frontend logic). Follow
superpowers:test-driven-development (red → green → refactor): write the FAILING
test FIRST, see it fail, THEN the implementation. Test QUALITY is judged, not just
presence: each new test must fail if the logic it covers breaks.

Test runner (scope it, do NOT run the whole suite):
  - frontend: pnpm --filter aurora-front test -- <file under test>

TDD applies to hand-written LOGIC: the pre-screen derive (triage.derive.ts), the
counter derivation, the launch query-param seeding, and behavior of the discard
dialog's Confirmar gate. It EXCLUDES @aurora-catalyst-generated code (the regenerated
investment-idea CRUD) — that is tested at the .eta template level (Framework mode),
never over the regenerable output.

Gates (fresh context, before commit/PR):
  - Security surface assessment (task 7) — evaluates the real diff; runs
    /security-review ONLY if a surface change was introduced. Expected: NO fire
    (reuses existing permissions/endpoints; no new secret/auth/upload/raw query).
  - judgment-day (task 8) — Complex-tier blind dual adversarial review; fix
    confirmed findings, then re-judge.

BACKEND: no hand-written code. Only the mechanical regen of investment-idea (task 2).
-->

## 1. Schema delta (YAML)

- [x] 1.1 Edit `blueprint/gap-finder/investment-idea.aurora.yaml`: add `discardCategory` (enum, 5 UPPERCASE options, nullable), `discardComment` (text, nullable), `discardedAt` (dateTime, nullable), in field order AFTER `isStudied` and BEFORE `createdAt`, with the Spanish descriptions from design.md §D1 (catalyst-schema conventions: description explains WHY).

## 2. Regeneration + .origin audit (HR-CODEGEN-001) — mechanical, NO TDD

- [x] 2.1 Run `catalyst generate back module --name=gap-finder/investment-idea --force` (regenerates field-schema, drizzle schema, DTOs, resolvers/controllers, GraphQL; runs `pnpm back:graphql:types` → new `GapFinderInvestmentIdeaDiscardCategoryEnum`).
- [x] 2.2 Run `catalyst generate front module --name=gap-finder/investment-idea --force` (regenerates CRUD columns/form/graphql/i18n + `frontend/src/app/aurora.types.ts` via `pnpm front:graphql:types`).
- [x] 2.3 Run `catalyst origin list --json` and audit EVERY `.origin`. For generated CRUD files with clean template deltas: `accept`. **CRITICAL — seed guard**: if any `.origin` appears for `backend/src/@app/gap-finder/gap-finder.seed.ts`, `catalyst origin diff` it and confirm (a) no `gapFinder.investmentIdea.*` permission is dropped, (b) `roleIds: []` preserved, (c) `row_id` identity unchanged; `reject` (keep current seed) on the least doubt. Expected: no seed `.origin` (module-scoped regen, no new permission).
- [x] 2.4 Verify build: `pnpm --filter aurora-back build` and `pnpm --filter aurora-front build` are green after regen (LSP editor errors are unreliable — trust the build).

## 3. Data access — pre-screen derive (TDD on the pure join)

- [x] 3.1 [TEST] Write FAILING tests (red) for `workbench/features/triage/triage.derive.ts` — a pure `deriveTriagePrescreen(ideas, companiesByTicker, studiesByCompanyId): TriageRow[]`: ticker with company + latest study → backed `{ peTtm, fcfYield, debt: deriveDebtTrafficLight(...) }` picking the MOST RECENT study per companyId; ticker with no company OR no study → `{ status: 'no-data' }`; the debt view delegates to `deriveDebtTrafficLight` (not reimplemented).
- [x] 3.2 [IMPL] Implement `triage.derive.ts` (import `deriveDebtTrafficLight` relatively from `../../ui/debt-traffic-light/debt.derive`). See green.
- [x] 3.3 [TEST] Write a FAILING test for `deriveTriageCounter(pendingCount): { pending, minutes }` (minutes = round(pendingCount × MINUTOS_POR_IDEA), constant documented). [IMPL] implement it. See green.
- [x] 3.4 Create the data-access wiring: reuse `INVESTMENT_IDEA_LIST_CONFIG` (from the `.../gap-finder/investment-idea` module barrel), `COMPANY_LIST_CONFIG`, `STUDY_LIST_CONFIG` (module barrels, HR-BARRELS-001) via fetchers (`queryPaginate` from `@aurora`) for the 3 batched queries (ideas where isStudied=false/deletedAt=null; companies where ticker IN; studies where companyId IN, order studyDate DESC).

## 4. Triage view (page + columns + cells)

- [x] 4.1 Create `triage.resolver.ts` (`ResolveFn`) seeding the ideas pagination (pattern of `investment-idea.resolvers.ts`).
- [x] 4.2 Create `triage.columns.ts` — curated columns: `actions` (sticky-left, FIRST), Idea (ticker mono + currency + muted name), Origen (source badge + `capturedAt` mono), Pre-screen (PER · FCF yield · debt traffic-light consuming the derived `TriageRow`). NO priority column (design.md §D6). Default order `capturedAt DESC`.
- [x] 4.3 Create `triage-actions-cell.component.ts` — `HlmDropdownMenuImports` dropdown: «Estudiar» · separator · «Descartar…» (destructive); on discarded rows «Restaurar». `injectFlexRenderContext` for the row; outputs to the page.
- [x] 4.4 Create `triage.page.ts` — default export, standalone, `host:{class:'block'}`; `provideIcons({ lucideInbox, ... })` + `provideTranslocoScope('gap-finder')`; `listContainerClass('standalone')`; `WorkbenchPageHeader [icon]="lucideInbox"` with the counter in an `[actions]` slot (or subtitle); `usePaginatedDataTable`/`useGraphqlList`; `useBreadcrumbs`. NO `WorkbenchPageShell`. Discarded rows de-emphasized + chip «Descartada · categoría».

## 5. Discard flow (dialog) + restore — TDD on the Confirmar gate

- [x] 5.1 [TEST] Write a FAILING component test (red) for `triage-discard-dialog.component.ts`: Confirmar disabled while category OR comment empty; enabled only when both set; emits the discard payload on confirm.
- [x] 5.2 [IMPL] Implement `triage-discard-dialog.component.ts` (`hlm-dialog`: category select of 5 options + comment textarea + Confirmar/Cancelar). See green.
- [x] 5.3 Wire discard/restore in `triage.page.ts` to `gapFinderUpdateInvestmentIdeaById` — discard sets `discardCategory`/`discardComment`/`discardedAt: <now ISO>`; restore sets the three to `null`. Reuses the generated mutation (no new endpoint/permission). Refresh the list after mutation.

## 6. Estudiar cross-link + launch query-params (TDD)

- [x] 6.1 [TEST] Write FAILING tests (red) for the launch query-param seeding in `workbench/features/launch/launch.page.ts`: `?ticker=AAPL&origin=IDEA` seeds the ticker (fires validation) and sets launch origin to `IDEA`; no params → empty ticker, origin `MANUAL` (regression).
- [x] 6.2 [IMPL] Add `route.snapshot.queryParamMap` reading in the launch constructor: seed `tickerInput$` from `ticker`; store `origin` in a signal (default `MANUAL`, `IDEA` when `origin=IDEA`) consumed by `onLaunch`. See green.
- [x] 6.3 Wire the «Estudiar» action in `triage.page.ts`: mark the idea `isStudied = true` via the update mutation, then `router.navigate(['/gap-finder/workbench/launch'], { queryParams: { ticker, origin: 'IDEA' } })`.

## 7. Navigation + i18n

- [x] 7.1 Add the «Bandeja de triaje» item to `workbench/workbench.navigation.ts` (`permission: 'gapFinder.investmentIdea.access'`, `url: '/gap-finder/workbench/triage'`, `icon: 'lucideInbox'`).
- [x] 7.2 Add the `triage` route to `workbench/workbench.routes.ts` (before any `:id` route) → lazy-load `features/triage/triage.page` with `resolve: { pagination: triageResolver }`.
- [x] 7.3 Add `lucideInbox` to `workbench/workbench-icons.providers.ts` ONLY if not already registered (grep `gapFinderIcons` + `gapFinderWorkbenchIcons` first — avoid TS2783 duplicate key).
- [x] 7.4 Add the `triage` block to `frontend/public/i18n/gap-finder/{es,en}.json` (title, subtitle, counter template, column headers, action labels, discard dialog labels + 5 category labels, «— sin dato», «Descartada», «Restaurar»). Add `navigation.Triage` to `frontend/public/i18n/navigation/{es,en}.json`.

## 8. Verification gates (FRESH context — NOT the implementer)

- [x] 8.1 [SECURITY ASSESSMENT] Evaluate the actual diff against the security surface (auth/authz, secrets, new endpoints, uploads, raw queries, crypto/token/session). Expected verdict: NO fire (reuses `gapFinder.investmentIdea.update`/`.get`/`.access`, no new endpoint/permission/secret; regenerated `@Auth` re-emitted identically). Run `/security-review` over the diff in FRESH context ONLY IF the implementation introduced a surface change (e.g. the design.md §D3 Alternativa B backend query). Fix confirmed findings before task 8.2.
- [x] 8.2 [VERIFICATION] Run `judgment-day` (Complex tier) in FRESH context: blind dual adversarial review of the diff. Judge TEST QUALITY (would each new test fail if the logic broke?), the regen/.origin audit, and the honesty of the pre-screen degradation. Fix confirmed findings, then re-judge.

## 9. Post-archive (business rules)

- [ ] 9.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the two new `gap-finder/investment-idea` rules declared in proposal.md (idea-level discard is not a decision; pre-screen derives only from ingested data) — the promote scaffold gets `state: proposed` + `[VERIFICAR]` markers; fill the body (Enunciado + Casos exhaustivos) and set `state: active`.
