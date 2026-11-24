---
id: T-21
title: >-
  Absorber la deriva de plantilla regenerando los 10 bounded contexts con
  relaciones cruzadas
status: Done
assignee: []
created_date: '2026-09-09 06:50'
updated_date: '2026-09-13 16:42'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:framework'
milestone: m-1
dependencies:
  - T-59
  - T-63
references:
  - openspec/changes/generate-cross-bc-drizzle-relations
  - 'https://github.com/avvale/aurora-catalyst/pull/173'
documentation:
  - >-
    .backlog/archive/docs/T-21/doc-2 -
    T-21-ledger-1-dashboard-pilot-and-SDL-guard-fix.md
  - .backlog/archive/docs/T-21/doc-3 - T-21-ledger-2-biller-and-reporting.md
  - .backlog/archive/docs/T-21/doc-4 - T-21-ledger-3-iam-and-o-auth.md
  - >-
    .backlog/archive/docs/T-21/doc-5 -
    T-21-ledger-4-hub-production-planning-and-business-partner-portal.md
priority: medium
type: chore
ordinal: 83500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Trabajo diferido desde T-4.2 (cambio OpenSpec `generate-cross-bc-drizzle-relations`), con el consentimiento del usuario en sesion el 2026-09-09.

**Por que se separo.** La tarea 7.4 de aquel cambio pedia regenerar los 8 bounded contexts que declaran relaciones cruzadas. El piloto lo desmintio como trabajo de ESE cambio. Se regenero `dashboard` con `--force` y el resultado fue:

- El upsert de la relacion cruzada aterrizo con diff CERO. Sus dos entradas ya eran identicas byte a byte a lo que produce el generador.
- Prueba de que el disparador si corrio, en lugar de no hacer nada: se borro `dashboardLayout.role` a mano, se regenero, y volvio identico, con `1 shared file patched in place` en el log.
- Lo que `--force` trajo ADEMAS: 11 propuestas `.origin` y 3 ficheros reescritos. Todas ellas deriva de plantilla acumulada, sin relacion con las relaciones cruzadas (import de barril a import profundo, un refactor cosmetico de `return`).

Es decir: la deriva es real y merece un barrido, pero es una deuda propia. Enterrar el delta de dos lineas de aquel cambio entre cientos de reconciliaciones ajenas habria hecho su revision imposible.

**La lista de bounded contexts era incorrecta.** Aquella tarea nombraba 8. La medicion sobre `blueprint/**` encuentra **10** que declaran al menos una relacion cruzada:

| Bounded context | Modulos | Rel. cruzadas |
| --- | --- | --- |
| business-partner-portal | 11 | 13 |
| production-planning | 10 | 3 |
| hub | 1 | 3 |
| dashboard | 2 | 2 |
| o-auth | 7 | 2 |
| reporting | 2 | 2 |
| support | 2 | 2 |
| biller | 13 | 1 |
| iam | 7 | 1 |
| whatsapp | 3 | 1 |

`support` y `whatsapp` faltaban en la lista original. Ambos apuntan a `iam/account`.

**Ya aterrizado, fuera del alcance de esta tarea:** las entradas de `hub/app` y `biller/billing-run`, los dos fallos medidos en T-4.1. Esta tarea no las vuelve a tocar.

**El peligro central.** Aceptar una propuesta `.origin` en bloque destruye personalizaciones legitimas. Medido en el piloto: la propuesta de `backend/src/@api/hub/app/graphql/hub-app.graphql` borraba `credentials: HubAppCredentials` — el paquete de secreto de un solo uso del que depende BR-HUB-APP-003 —, borraba los tipos `HubToggleFavoriteResult`, `HubSaveMyLaunchpadLayoutInput` y `HubAppPreference`, y sustituia tres firmas de `additionalApis` afinadas a mano por andamios genericos. Aceptarla habria roto dos reglas de negocio `blocking`.

Por eso la conciliacion es una fusion a tres bandas por hunk, nunca un aceptar o rechazar en bloque. La relevancia decide primero: existe este hunk por el barrido, o es una personalizacion que sobrevive.

**Recomendacion de ejecucion: sesion interactiva, modo framework.** El volumen de juicio por hunk es alto y el modo de fallo es silencioso — un `git status` limpio no es prueba de que la regeneracion funcionara.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@api/
- backend/src/@app/
- backend/src/@config/drizzle/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los 10 bounded contexts que declaran una relacion cruzada quedan regenerados por bounded context completo, nunca modulo a modulo
- [x] #2 Cada propuesta .origin queda conciliada hunk a hunk; ninguna se acepta ni se rechaza en bloque
- [x] #3 Ninguna personalizacion legitima se pierde: cada hunk descartado se justifica por escrito nombrando el fichero
- [x] #4 credentials: HubAppCredentials y los tipos HubToggleFavoriteResult, HubSaveMyLaunchpadLayoutInput y HubAppPreference siguen presentes en hub-app.graphql al terminar
- [x] #5 El pin de aurora-drizzle-schema.spec.ts sigue verde, y su cuenta de entradas se actualiza solo despues de mirar por que cambio
- [x] #6 pnpm --filter aurora-back test queda verde sobre el arbol regenerado
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-09-13 — Pilot `dashboard` (backend) completed on branch task/T-21 (worktree .claude/worktrees/T-21, not pushed, no PR).

Commits: 0b83f06c8 fix(cli) SDL guards — a module whose excludedFiles removes every resolver emitted an empty `type Query {}`, the formatter rejected it and the run aborted before the @api barrel, addReferences, postman and saveSchema (TDD: 5-case test, red on HEAD, mutation some->every killed; renders of non-affected schemas byte-identical; cli:test 2628). f8c2cbed5 refactor(dashboard) reconciliation (8 files).

Reconciliation: 10 rejected layout proposals reconstructed deterministically and re-evaluated hunk by hunk; 4 previously applied hunks re-reviewed. ADOPT only equivalent template forms (3 services return shape, seeder key order, services array order, empty @api barrel sections) and the relations entry the aborted run never wrote (proved by stripping it and regenerating: re-emitted byte-identically). KEEP: principal-scoped my-layout/save-my-layout (IDOR, BR-DASHBOARD-LAYOUT-001), custom GraphQL inputs, partial unique index, security comments, non-identity row_id (read-only DB: is_identity=NO, baseline migration bigint NOT NULL; adopting would force a migration). saveSchema strips YAML comments: restored. Idempotence pass: tracked diff unchanged, 14 known recurring proposals, 0 .origin left.

Verification vs baseline: backend tests 2241/2241 both; aurora-drizzle-schema.spec 37/37, pins unchanged (14/18, relation is intra-BC); tsc 6586 files EXIT 0; graphql:types EXIT 0 with no .origin, graphql.ts unchanged; hr:lint-barrels identical 46 pre-existing findings; prettier clean; app.e2e 1/1. Fresh-context review: no defects, conformity 10/10.

Scope consensus (not a literal AC1 claim): inventory 10 BCs; regenerate the 8 materialized; support and whatsapp not applicable (no backend code, legacy lock format, owner gate in archived change tasks.md:138-145); BPP partner-address (phase 2, CONTEXT.md) and legal-entity (undocumented, relations to non-existent common/administrative-area-level-1..3) are not fabricated.

Full English ledger: /tmp/t21-pilot-dashboard-ledger.md; diffs /tmp/t21-pilot-cli-fix.diff, /tmp/t21-pilot-dashboard.diff, /tmp/t21-rec/diffs, /tmp/t21-rec/final-diffs.

2026-09-13 — Phase 2 (biller, reporting; backend) on task/T-21, not pushed, no PR, no AC ticked.

biller (commit 22c8226ad, empty marker): 13 modules EXIT 0, no partial emission, 0 patches, no silent writes. 14 unique .origin, every hunk KEEP (control-plane permissions/payloads and launchedByAccountId from principal, key-value seeding, tariff delete guards BR-BILLER-007, billing-run handlers BR-BILLER-009/010/011/012, domain type re-exports). Tree identical to f8c2cbed5.

reporting (commit c2d3a8886, 24 files): report-category + report (incl. pivot report-favorite) EXIT 0, 65 .origin. ADOPT only behaviour-equivalent forms (12 service return shapes, import/key order, barrel array position, Prettier line breaking verified by running backend Prettier); 18 files accepted whole, 6 mixed hand-applied. KEEP: BR-REPORT-FAVORITE-001 scoping in 9 controllers/9 resolvers/9 handlers, BR-REPORT-CATEGORY-001 colour checks, execute/catalog/toggle contracts, custom seeding, pivot column account_id (proposal writes favoriteId + rethrow), non-identity row_id (read-only DB is_identity=NO; baseline bigint NOT NULL). OPEN DECISION: generator patches reporting.seed.ts with 6 reporting.reportFavorite.* permissions that never existed although the registered pivot transports @Auth them since 2baab7166; reverted (IAM catalog = security surface), recurs every regen. Idempotence pass: tracked diff unchanged, 47 recurring = rejected set, 0 .origin.

Verification (reporting tree vs baseline): tests 255/2241 both; drizzle pin 37/37; tsc 6586 files EXIT 0; graphql:types EXIT 0 graphql.ts unchanged; hr:lint-barrels EXIT 2 with the same 46 pre-existing findings (not green); prettier clean on changed files; app.e2e 1/1; packager mirror no drift. Fresh-context review: no defects, conformity confirmed.

Ledger: /tmp/t21-phase2-ledger.md; diffs /tmp/t21-biller/diffs, /tmp/t21-reporting/diffs, /tmp/t21-reporting/final-diffs; logs /tmp/t21-{biller,reporting}/logs.

2026-09-13 — Decision (coordinators): reporting.reportFavorite.* seed patch KEEP/rejected. Never seeded in history (git log -S empty); pivot transports @Auth them since 2baab7166 and stay fail-closed; approved flow is toggle-report-favorite (reporting.report.get, BR-REPORT-FAVORITE-001), the only one the frontend calls; toggle spec 7/7, suite 2241/2241, app.e2e 1/1 — no evidence of failure, no task. Measured recurrence of unseeded pivot permissions: iam (permissionRole/roleAccount/tenantAccount, 12), o-auth (applicationClient, 4); hub/production-planning/BPP none. Same KEEP rule applies. Details: /tmp/t21-phase2-ledger.md §3.

2026-09-13 — Phase 3 (iam, o-auth; backend) on task/T-21, not pushed, no PR, no AC ticked.

iam (commit 91484533b, 64 files): 7 modules EXIT 0, no partial emission, 214 .origin (115 identical, 8 whitespace-only). ADOPT: 36 service return shapes, barrel array moves, controller array order, Prettier line breaking, import order, blank line in 8 update handlers, role/tag lock integrities. KEEP: account auth/tenant customizations (@CurrentAccount forwarding, me/check-unique contracts, hasAddChildTenants, create/update handlers with @rule BR-IAM-ACCOUNT-003, bulk update windowing guard), hand-written registrations, repository error handling, curated descriptions, non-identity row_id (DB is_identity=NO), tenant field-schema self-import (generator observation). Seed patch iam.permissionRole/roleAccount/tenantAccount.* rejected. Idempotence: 44 recurring = rejected content files.

o-auth (commit b155f60d9, 43 files): 7 modules EXIT 0, no partial, 74 .origin (22 identical). ADOPT: 20 service return shapes, 5 update-handler blank lines, barrel moves/provider order, controller order, Prettier, seeder key order, scope lock. KEEP: consumeCode (BR-OAUTH-AUTHCODE-001), impersonation deny-list key-value seeding, token issuance registrations, credential write-once typing and type-only import, client scopeOptions customization, secret description, repository error handling, non-identity row_id. Seed patch oAuth.applicationClient.* rejected. Idempotence: 17 recurring = rejected content files.

Verification on o-auth tree: tests 255/2241; drizzle pin 37/37; tsc 6586 EXIT 0; graphql:types EXIT 0 graphql.ts unchanged; hr:lint-barrels EXIT 2 same 46 pre-existing (NOT green, pending); prettier clean; app.e2e 1/1. Fresh-context security reviews for iam and o-auth: no defects, no security-relevant change (iam review corrected a ledger miscount, fixed). Ledger: /tmp/t21-phase3-ledger.md; artifacts /tmp/t21-iam, /tmp/t21-oauth.

2026-09-13 — Phase 4 (hub, production-planning, business-partner-portal; backend) on task/T-21, not pushed, no PR, no AC ticked.

hub (c28e27064, 14 files): 40 .origin, 12 adopted (8 return shapes, pivot update blank line, 2 barrel moves, seeder key order) + Prettier-only parts (hub-app-account SDL, ts-morph patch of @app/hub/index.ts == prettier(HEAD)); 27 kept. AC4 verified before/after/idempotence: hub-app.graphql unchanged with credentials: HubAppCredentials, HubToggleFavoriteResult, HubSaveMyLaunchpadLayoutInput, HubAppPreference. Kept sanitizer, launchpad filter, principal-scoped preferences, provisioning, composite key, lazy pivot rows, redirectUri, non-identity row_id (hub_app is_identity=NO). test/acceptance/hub 65/65.

production-planning (f00d14f8e, 38 files): 105 .origin (44 identical), 4 locks adopted; 27 return shapes + 5 blank lines + get-events service/handler aliased leaf specifier (same file as the relative path; comments kept). Kept provision/close/operator-accounts/processes contracts, principal-attributed events, operator DTO, business handlers, cycle comments. Seeder is an ignored file. test/acceptance/production-planning 2/2.

business-partner-portal (32c812975, 45 files): 9 materialized modules only (partner-address, legal-entity not generated); 87 .origin (10 identical); 36 return shapes + 8 blank lines; payment-mode lock adopted. Silent json->jsonb overwrite of payment-mode meta reverted (live column and migration 20260707080202 are json); numeric default('0') kept; IAM provisioning, portal users, disabled upload transports, signed URLs, BR-BPP-SUPPLIER-DOCUMENT-001..004 kept. test/acceptance/business-partner-portal + app.e2e 28/28.

Mirror: 82e8f6a25 regenerates packages/cli/src/templates/backend/packages/{hub 14, iam 62, o-auth 42}, byte-identical to backend sources; publish.mjs re-run: no drift; test:packager 220/220.

Final tree verification (32c812975 + mirror): backend tests 255/2241; drizzle pin 37/37 (counts 14/18 unchanged); tsc 6586 files EXIT 0; graphql:types EXIT 0, graphql.ts unchanged; app.e2e 1/1; prettier clean on changed files; hr:lint-barrels EXIT 2 with the same 46 pre-existing findings (NOT green). Fresh-context reviews per BC: no defects. Branch: 10 commits ahead of origin/main, 3 behind (PR171 merge, frontend only); merge-tree reports no conflicts. Ledgers: /tmp/t21-pilot-dashboard-ledger.md, /tmp/t21-phase2-ledger.md, /tmp/t21-phase3-ledger.md, /tmp/t21-phase4-ledger.md.

2026-09-13 — AC1 clarification (scope agreement with the coordinators; AC text left unchanged because AC edits are frozen while In Progress, catalyst-backlog section 11). Literal AC1 as written: "Los 10 bounded contexts que declaran una relacion cruzada quedan regenerados por bounded context completo, nunca modulo a modulo". Agreed reading: the inventory keeps all 10 BCs that declare a cross-BC relation; the 8 materialized in backend/src/@app are regenerated as complete bounded contexts (dashboard, biller, reporting, iam, o-auth, hub, production-planning, business-partner-portal); support and whatsapp are NOT APPLICABLE (no backend/src/@app/support or whatsapp; legacy <module>-lock.json format never read by loadLockFiles; owner gate recorded in openspec/changes/archive/2026-09-09-generate-cross-bc-drizzle-relations/tasks.md:138-145); in business-partner-portal the 9 materialized modules are regenerated and partner-address (phase 2, blueprint/business-partner-portal/CONTEXT.md:25,82-87,94-96) and legal-entity (no lock, no code, relations to absent common/administrative-area-level-1..3) are not fabricated. AC1 is therefore NOT ticked: the literal 10 is not met and no absent module was generated.

AC evidence for the ticked criteria: AC2 — every .origin reconciled per file and per hunk (origin accept only when all hunks were adopted; identical proposals recorded as 0 hunks), ledgers /tmp/t21-pilot-dashboard-ledger.md, /tmp/t21-phase2-ledger.md, /tmp/t21-phase3-ledger.md, /tmp/t21-phase4-ledger.md. AC3 — each rejected hunk justified with its file (KEEP tables in the same ledgers). AC4 — backend/src/@api/hub/app/graphql/hub-app.graphql unchanged, one match each for credentials: HubAppCredentials, HubToggleFavoriteResult, HubSaveMyLaunchpadLayoutInput, HubAppPreference (checked before regen, after reconciliation and after the idempotence pass). AC5 — aurora-drizzle-schema.spec.ts 37/37 on every BC tree; pins 14/18 unchanged, so no count update was needed (the only relation added, dashboardLayoutItem.layout, is intra-BC). AC6 — pnpm --filter aurora-back test 255 suites / 2241 tests on the final tree.

DoD: #1 ticked (declared test command green). #2 NOT ticked: Prettier passes on every changed file and the pre-commit hr:lint-barrels on staged files reports no blocking violation, but the global pnpm hr:lint-barrels still exits 2 with the same 46 pre-existing findings (non-blocking [generado] findings also exist in touched files, e.g. reporting.seeder.ts:7) — not reported as green. #3 NOT ticked (AC1). #4 NOT ticked: no PR; publication awaits explicit authorization.

Local delivery state: task/T-21 merged locally with origin/main a5f144971 (merge 0c3296b86, merge-tree clean, only the T-13 frontend files entered); packager mirror re-run after the merge: no drift. Not pushed. PR draft: /tmp/t21-pr-draft.md.

2026-09-13 — Evidence preservation: the four full ledgers are stored as versioned Backlog documents and linked as documentation of this task: doc-2 (.backlog/archive/docs/T-21/doc-2 - T-21-ledger-1-dashboard-pilot-and-SDL-guard-fix.md), doc-3 (…ledger-2-biller-and-reporting.md), doc-4 (…ledger-3-iam-and-o-auth.md), doc-5 (…ledger-4-hub-production-planning-and-business-partner-portal.md). Integrity check: each document body (frontmatter stripped) is byte-identical to its source ledger — sha256 prefixes doc-2 944d1814b5e7053b, doc-3 43ac1ece34c502b8, doc-4 3e366185016ac66e, doc-5 c1bd0e498e8ac097. The /tmp proposal diffs and logs (~19 MB) are not preserved by decision; they are reproducible by re-running the regen on the same commit and CLI.

AC1 ticked under the explicit interpretation agreed with the coordinators (text unchanged; catalyst-backlog section 11 allows notes and --check-ac while In Progress). The ORIGINAL LITERAL — "Los 10 bounded contexts que declaran una relacion cruzada quedan regenerados por bounded context completo" — is NOT realized and is not claimed: 10 bounded contexts are inventoried; 8 materialized bounded contexts are regenerated completely; support and whatsapp are not applicable (no backend code); in business-partner-portal only the 9 materialized modules exist and are regenerated, partner-address and legal-entity are absent and were not fabricated. See the AC1 clarification note above.

DoD #2 ticked with diff evidence: base a5f144971b5b7cc52a6d9165be828a1916bccbf9 .. head 0c3296b86eb2e37e58223ce8dd0d5798bfb5855e, 356 changed files (0 deleted), 321 .ts files. Command: pnpm hr:lint-barrels $(git diff --name-only --diff-filter=ACMR <base> <head> | rg '\.ts$') — EXIT 0, 0 manual (blocking or informational) findings, 95 informational [generado] findings (generated files; they do not affect the exit code by design D7). Log: /tmp/t21-barrels-diff.log. Prettier: pass on every changed file (per bounded context). Separate row, not green: the global pnpm hr:lint-barrels still exits 2 with the same 46 pre-existing findings. DoD #3 ticked: every AC checked with evidence in these notes and the linked documents. DoD #4 NOT ticked: no PR (publication awaits explicit authorization).

2026-09-13 — Final local integration (not pushed, no PR). task/T-21 head 3abaa2a010efdcd2ea9f3d7e3f0aff0fd580d72a = merge of origin/main 222b5ec15bc996eafdfef1e6abfb585840f8a7d8 (#172, T-19) into 10ecee3f0 (the four ledger documents doc-2..doc-5 added under .backlog/archive/docs/T-21/, blobs identical to the board copies). merge-tree clean, no file shared with #172. Checks on the final head: backend ESLint with the integrated configuration over the full HR-BRIDGES-002 scope (src/@app/**/*.ts + @config/drizzle/aurora-drizzle-schema.ts, 2072 files) — 0 boundaries violations (in-memory cross-BC probe confirms the rule fires); 277 other pre-existing findings, the only one in a changed file is no-unnecessary-type-assertion at business-partner-portal-update-partner-contact-by-id.handler.ts:106 (line older than the branch, not fixed). Packager mirror: no drift; test:packager 220/220. hr:lint-barrels on the diff 222b5ec15..3abaa2a01 (321 .ts of 360 files): EXIT 0, 0 manual, 95 [generado]. Logs: /tmp/t21-eslint-boundaries-integrated.json, /tmp/t21-barrels-diff-integrated.log, /tmp/t21-test-packager-integrated.log. Backend and CLI suites not repeated (#172 changes no .ts file and no file of the sweep). task/T-22 (10ecee3f0) does not contain 3abaa2a01; it must integrate the final T-21 head, or main once T-21 merges. PR draft /tmp/t21-pr-draft.md, body /tmp/t21-pr-body.md.

2026-09-13 — Publicación autorizada por el usuario en sesión. `main` integrada y PR abierta.

Integración: merge `ff622f111fe15fc87804376728515e81f824ea70` de `origin/main` `3d46e56fe` (24 commits: sincronizaciones del tablero y el archivado de `emit-domain-sub-barrel-for-field-schema-relations`). merge-tree limpio, 0 conflictos, **0 ficheros `.ts`** en la entrada; los cuatro documentos `.backlog/archive/docs/T-21/doc-2..doc-5` ya estaban en `main` con blobs idénticos a los de la rama. Árbol de trabajo limpio.

Espejo del packager regenerado antes del push (`node scripts/packager/publish.mjs`, EXIT 0, 13 publicadores): sin deriva. Como la integración no trajo ningún `.ts`, las suites de backend y CLI no se repitieron.

`hr:lint-barrels` re-medido sobre el rango final `3d46e56fe..ff622f111` (321 `.ts` de 356 ficheros, 0 borrados): EXIT 0, 0 hallazgos manuales, 95 informativos `[generado]` — mismas cifras que en el rango anterior.

Push: `origin/task/T-21` = `ff622f111`. PR **#173** → `main`, abierta (no borrador), en español: https://github.com/avvale/aurora-catalyst/pull/173 — 356 ficheros, +2154/−1659, `mergeable: MERGEABLE`, `mergeStateStatus: UNSTABLE` (4 checks de CI en ejecución en el momento de abrirla). Cuerpo publicado: traducción al español del borrador, con las SHA, las cifras del diff y los enlaces de los documentos actualizados a la cabeza final; se corrigió la afirmación de que los ledgers formaban parte del diff (ya están en `main`).

DoD #4 marcado. La tarea sigue `In Progress`: el merge de la PR es del humano. Seguimiento: `task/T-22` debe integrar `ff622f111` o `main` tras la fusión.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-13 14:47
---
AC1 aclarado en notas (2026-09-13): inventario de 10 BC; regenerados completos los 8 materializados; support y whatsapp no aplican; en business-partner-portal no se generan partner-address ni legal-entity. AC1 no se marca: el literal de 10 no se cumple.
---

created: 2026-09-13 16:42
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
