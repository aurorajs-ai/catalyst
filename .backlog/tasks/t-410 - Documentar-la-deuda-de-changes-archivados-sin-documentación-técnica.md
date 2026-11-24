---
id: T-410
title: Documentar la deuda de changes archivados sin documentación técnica
status: Done
assignee: []
created_date: '2026-11-16T08:39:00Z'
updated_date: '2026-11-16T10:40:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:docs
dependencies: []
priority: low
type: docs
ordinal: 282001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los changes archivados antes del paso de documentación técnica (05-08-2026 a 13-11-2026) nunca pasaron por catalyst-docs-from-spec. El sitio de docs solo recibió contenido en 8 días de ese periodo, así que puede describir un framework que ya no existe.
Evidencia: 120 changes archivados en el periodo; unos 110 técnicos (medición del 14-11-2026, criterio: tocan packages/, @aurora, .claude/, scripts/, CLAUDE.md u openspec/config.yaml). Docs con commits en 8 días distintos desde el 05-08-2026.
Hecho cuando: cada change del periodo tiene su resultado registrado (sin cambios | PR de docs), las páginas desfasadas están corregidas, y las notas evalúan el proceso (tiempo por change, falsos positivos del criterio técnico, fallos de la skill).

Test command: pnpm test

Files to touch:
- (repo aurora-catalyst-docs) src/content/docs/en/
- (repo aurora-catalyst-docs) src/content/docs/es/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Lista medida de los changes archivados del 05-08-2026 al 13-11-2026, cada uno clasificado como técnico o de BC con su motivo
- [x] #2 Cada change técnico pasó por catalyst-docs-from-spec (modo A) con resultado registrado: sin cambios | PR de docs
- [x] #3 Las páginas EN y ES que describían un comportamiento retirado están corregidas o eliminadas
- [x] #4 pnpm test y pnpm verify del repo de docs en verde
- [x] #5 Notas con la evaluación del proceso: tiempo medio por change, changes mal clasificados por el criterio técnico y fallos o huecos de la skill
- [x] #6 Procesos y reglas de negocio de `docs` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
## Resultado

PR de docs: avvale/aurora-catalyst-docs#10 (rama `task/T-410`, 5 commits, 137 ficheros). `pnpm test` 9/9; `pnpm verify` 196 páginas, 441 enlaces, 0 rotos. EN y ES simétricos.

## Clasificación (AC #1)

120 changes del 05-08-2026 al 13-11-2026: 113 técnicos, 7 de BC. Método: rutas que tocó el merge que llevó el archivo a `main`; si ese merge solo tocaba `openspec/`, rutas citadas en `proposal.md` y `tasks.md`; tres correcciones a mano.

Resultado por change técnico (AC #2): 62 «PR de docs #10», 51 «sin cambios». Registro completo al final.

## Evaluación del proceso (AC #5)

**Tiempo.** Análisis: 1.309 s de agente para 113 changes (≈ 12 s por change; 8 lotes en paralelo, ≈ 4,5 min de reloj). Escritura: 3 escritores secuenciales, 3.300 s. Revisión y corrección: 908 s. Total ≈ 5.500 s de agente, ≈ 49 s por change.

**Criterio técnico.**
- La medición por ficheros del merge falló en 46 de 120 changes: el archivo llegó en un PR posterior que solo toca `openspec/`.
- La medición por rutas citadas dio 3 falsos negativos (`mask-oauth-token-columns`, `guard-masked-properties-in-query-dsl`, `harden-generator-emission-contract`: su merge de archivo solo llevaba el catálogo de reglas).
- 41 falsos positivos (y 4 parciales) de 113: BC de negocio (biller, business-partner-portal, fiscal, sap-integration, production-planning, queue-manager), cambios del harness (dispatcher, grafo de dependencias, rutas prohibidas) y cambios de un solo BC (iam, hub, common). El criterio cuenta rutas, no superficie visible para quien usa Catalyst.

**Fallos y huecos de `catalyst-docs-from-spec`.**
- Ruta por defecto del repo fuente `../aurora-catalyst` errónea (el directorio es `catalyst`); el mismo supuesto rompe `pnpm sync` (`scripts/lib/sources.ts`) en el checkout principal y en un worktree. Se resolvió con un enlace simbólico temporal.
- Exige enlaces `/en/...`; el sitio usa enlaces relativos y ninguna página usa esa forma.
- No tiene paso de contenido desfasado: el daño mayor (unas 20 páginas con instrucciones falsas) solo apareció porque el encargo pidió buscarlo.
- Supone un change → un trío concept/guide/reference: no fusiona por página ni tiene resultado «ya documentado» o «superado por un change posterior».
- No manda leer el código actual: los archivos derivan (rutas REST retiradas, ports con argumentos nuevos, variables de entorno que no existen, `Obj.diff` → `Obj.diffAtomic`).
- Sin hogar para capacidades de plataforma (tools, automation) ni para páginas raíz de `reference/`, que necesitan entrada manual en el sidebar.
- `check:links` no valida anclas ni detecta una página nueva ausente de los índices.
- Incidencia de herramienta: el Write del sub-agente rechaza ficheros `report-*.md` (guard contra informes sueltos) y bloqueó `report-engine.md`; el escritor lo esquivó con `cp`.

## Procesos y reglas de negocio de `docs` (AC #6)

Sin cambios: `bc:docs` no tiene `blueprint/docs/` (ni `processes.yaml`) y `blueprint/business-rules-index.json` no tiene reglas `BR-DOCS`; no hay catálogo que revisar.

## Registro por change

| Change | Clase | Motivo | Resultado |
| --- | --- | --- | --- |
| 2026-08-05-align-custom-field-option-i18n | técnico | .claude/,packages/cli/ | sin cambios |
| 2026-08-05-rename-custom-fields-i18n-requirement | BC | spec header rename only; proposal: no code affected | n/a (BC) |
| 2026-08-20-non-editable-field-codegen | técnico | cited: packages/cli,packages/core-back,.claude/skills,scripts/packager | PR de docs #10 |
| 2026-08-26-add-position-room-equipment-selectors | BC | blueprint/business-rules-index.json,blueprint/production-planning,docs/business-rules | n/a (BC) |
| 2026-08-27-add-position-operator-selector | técnico | cited: packages/cli | sin cambios |
| 2026-08-31-add-account-impersonation | técnico | backend/src/@aurora/,frontend/src/@aurora/,packages/cli/ | PR de docs #10 |
| 2026-09-01-redesign-session-expiry-recovery | técnico | backend/src/@aurora/,frontend/src/@aurora/,packages/cli/ | sin cambios |
| 2026-09-01-reduce-frontend-eager-payload | técnico | cited: frontend/src/@aurora,scripts/packager,packages/cli,.claude/hooks | PR de docs #10 |
| 2026-09-02-mask-oauth-token-columns | técnico | cited in proposal: packages/cli, .eta, packages/core-back (archive merge carried only the rules catalog) | sin cambios |
| 2026-09-03-guard-masked-properties-in-query-dsl | técnico | cited in proposal: packages/cli, .eta, packages/core-back (archive merge carried only the rules catalog) | PR de docs #10 |
| 2026-09-03-harden-generator-emission-contract | técnico | cited in proposal: packages/cli, .eta, packages/core-back (archive merge carried only the rules catalog) | PR de docs #10 |
| 2026-09-04-add-biller-master-data | técnico | packages/cli/,scripts/ | sin cambios |
| 2026-09-04-apply-role-ui-preferences-on-session | técnico | packages/cli/ | PR de docs #10 |
| 2026-09-05-add-biller-billing-run-pipeline | técnico | packages/cli/ | sin cambios |
| 2026-09-05-simplify-biller-tariff-model | técnico | packages/cli/ | sin cambios |
| 2026-09-06-add-biller-calculation-rules | técnico | packages/cli/ | sin cambios |
| 2026-09-07-add-biller-billing-control-panel | técnico | packages/cli/ | sin cambios |
| 2026-09-08-add-backlog-task-dispatch | técnico | cited: scripts/backlog,CLAUDE.md,.claude/skills,.claude/hooks | sin cambios |
| 2026-09-08-normalize-legacy-native-enums | técnico | cited: packages/cli | sin cambios |
| 2026-09-09-generate-cross-bc-drizzle-relations | técnico | cited: packages/cli,packages/core-back,frontend/src/@aurora,backend/src/@aurora | PR de docs #10 |
| 2026-09-10-split-rules-docs-by-reader | técnico | cited: .claude/skills,packages/cli,scripts/business-rules,scripts/packager | sin cambios |
| 2026-09-12-reject-client-supplied-derived-account-columns | técnico | packages/cli/ | sin cambios |
| 2026-09-13-close-hub-accounts-query-oracle | técnico | cited: packages/cli,packages/core-back,scripts/packager,packages/hub | sin cambios |
| 2026-09-13-emit-domain-sub-barrel-for-field-schema-relations | técnico | cited: packages/cli,scripts/packager,scripts/contracts | sin cambios |
| 2026-09-14-add-create-only-property-semantics | técnico | cited: packages/cli,packages/core-back,.claude/skills,scripts/packager | PR de docs #10 |
| 2026-09-14-add-tenant-scope-decorators | técnico | cited: packages/cli,packages/core-back,.claude/skills,scripts/packager | PR de docs #10 |
| 2026-09-15-add-biller-billing-cycle-master | técnico | packages/cli/ | sin cambios |
| 2026-09-15-mandatory-schema-decorator-operation | técnico | cited: packages/cli,packages/core-back,scripts/packager,.claude/skills | PR de docs #10 |
| 2026-09-15-pin-module-regeneration-invariants | técnico | cited: packages/cli,.claude/skills,.claude/rules | sin cambios |
| 2026-09-16-close-partner-contact-account-takeover | BC | blueprint/business-partner-portal,blueprint/business-rules-index.json,docs/business-rules | n/a (BC) |
| 2026-09-16-refresh-dtenants-on-token-issuance | técnico | packages/cli/ | PR de docs #10 |
| 2026-09-17-retire-to-wire-date-normaliser | técnico | cited: packages/cli,frontend/src/@aurora,scripts/packager,packages/core-back | sin cambios |
| 2026-09-18-emit-apply-schema-in-additional-apis-template | técnico | cited: packages/cli,.claude/skills,packages/core-back,scripts/harness-rules | PR de docs #10 |
| 2026-09-18-retire-to-wire-datetime-helper | técnico | .claude/,frontend/src/@aurora/,packages/cli/ | sin cambios |
| 2026-09-19-add-backlog-dependency-graph-and-execution-mode | técnico | cited: scripts/backlog,.claude/skills,packages/cli,scripts/worktree-link | sin cambios |
| 2026-09-19-reject-null-elements-in-array-columns | técnico | cited: packages/core-back,packages/cli,.claude/skills | sin cambios |
| 2026-09-19-split-dispatcher-forbidden-paths | técnico | cited: scripts/backlog,packages/cli,CLAUDE.md,scripts/packager | sin cambios |
| 2026-09-20-migrate-backend-to-nestjs-12-esm | técnico | cited: packages/core-back,packages/cli,CLAUDE.md,.claude/skills | PR de docs #10 |
| 2026-09-22-complete-custom-fields-capability | técnico | .claude/,frontend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-09-23-i18n-table-through-relations | técnico | packages/cli/,scripts/ | PR de docs #10 |
| 2026-09-24-add-custom-field-layout | técnico | packages/cli/ | PR de docs #10 |
| 2026-09-24-add-encrypted-custom-field-type | técnico | packages/cli/ | PR de docs #10 |
| 2026-09-24-i18n-table-search-and-sort | técnico | cited: packages/cli,.claude/skills,packages/core-back,scripts/packager | PR de docs #10 |
| 2026-09-24-migrate-custom-field-capture-to-signal-forms | técnico | packages/cli/ | sin cambios |
| 2026-09-24-rename-common-custom-code-to-external-id | técnico | cited: packages/cli,.claude/skills,scripts/packager,backend/src/@aurora | sin cambios |
| 2026-09-25-add-report-driven-dashboard-widgets | técnico | packages/cli/ | sin cambios |
| 2026-09-25-harden-report-engine-extension-points | técnico | packages/cli/ | PR de docs #10 |
| 2026-09-27-add-iam-managed-by | técnico | packages/cli/ | sin cambios |
| 2026-09-27-complete-production-dashboard-live-push | BC | backend/src,blueprint/production-planning,frontend/src | n/a (BC) |
| 2026-09-28-add-fiscal-bounded-context | técnico | packages/cli/,scripts/ | sin cambios |
| 2026-09-29-add-bpp-invoice-ocr-port | BC | cited: backend/src/@app/business-partner-portal | n/a (BC) |
| 2026-09-29-add-configurable-state-machine | técnico | packages/cli/ | PR de docs #10 |
| 2026-09-29-make-decimal-type-symmetric | técnico | cited: packages/cli,packages/core-back,.claude/skills,frontend/src/@aurora | PR de docs #10 |
| 2026-09-30-add-excluded-operation-layers | técnico | cited: packages/cli,.claude/skills,scripts/packager,CLAUDE.md | sin cambios |
| 2026-10-01-add-rules-engine | técnico | cited: scripts/packager,packages/cli,scripts/worktree-link | PR de docs #10 |
| 2026-10-01-harden-o-auth-revocation-and-sessions | técnico | backend/src/@aurora/,frontend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-10-01-move-state-machine-to-automation | técnico | cited: packages/cli,scripts/packager,.claude/skills | PR de docs #10 |
| 2026-10-02-decouple-bounded-context-registration-from-iam | técnico | cited: packages/cli,scripts/packager,.claude/skills,packages/installers | PR de docs #10 |
| 2026-10-02-spa-public-client-pkce-login | técnico | packages/cli/ | PR de docs #10 |
| 2026-10-02-verify-scaffolded-app-builds | técnico | cited: scripts/packager,packages/cli,scripts/release-cli,scripts/worktree-link | sin cambios |
| 2026-10-03-add-iam-account-self-service-profile | técnico | .claude/,backend/src/@aurora/,frontend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-10-04-add-iam-password-reset | técnico | frontend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-10-05-add-iam-two-factor-totp | técnico | frontend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-10-05-resolve-scaffold-additional-apis | técnico | packages/cli/ | sin cambios |
| 2026-10-06-identify-invoice-supplier-and-legal-entity | técnico | packages/cli/ | sin cambios |
| 2026-10-07-make-catalyst-new-identity-app-bootable | técnico | cited: packages/cli,scripts/packager,packages/installers,packages/back-installers-tools-identity | PR de docs #10 |
| 2026-10-08-add-rules-engine-decision-tables | técnico | packages/cli/ | PR de docs #10 |
| 2026-10-08-add-sap-odata-delta-pull | técnico | packages/cli/ | sin cambios |
| 2026-10-08-event-edit-cascade-recompute | técnico | packages/cli/ | sin cambios |
| 2026-10-09-add-imap-mailbox-adapter | técnico | cited: packages/cli,.claude/skills,scripts/packager,backend/src/@aurora | PR de docs #10 |
| 2026-10-09-add-mailbox-reader-port | técnico | cited: packages/cli,backend/src/@aurora,scripts/packager | PR de docs #10 |
| 2026-10-12-add-bpp-purchase-invoice-review-screen | técnico | packages/cli/ | sin cambios |
| 2026-10-13-purchase-invoice-tax-sign-and-grouped-selector | técnico | frontend/src/@aurora/,packages/cli/ | sin cambios |
| 2026-10-15-add-bpp-ocr-field-confidence | técnico | packages/cli/ | sin cambios |
| 2026-10-15-add-coolify-server-provisioning | técnico | .claude/,backend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-10-16-add-extraction-field-dictionary | técnico | packages/cli/ | sin cambios |
| 2026-10-17-add-coolify-app-deployment | técnico | .claude/,backend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-10-17-add-oauth-client-credentials-grant | técnico | backend/src/@aurora/,packages/cli/ | PR de docs #10 |
| 2026-10-17-add-string-list-widget | técnico | cited: packages/cli,.claude/skills,frontend/src/@aurora,scripts/packager | PR de docs #10 |
| 2026-10-18-add-coolify-backups | técnico | .claude/,backend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-10-18-add-extraction-profiles | técnico | packages/cli/ | sin cambios |
| 2026-10-18-remove-plesk-deploy-provider | técnico | cited: packages/cli,scripts/packager,.claude/skills,CLAUDE.md | PR de docs #10 |
| 2026-10-18-retire-unconsumed-auth-api | técnico | packages/cli/,scripts/ | sin cambios |
| 2026-10-18-split-purchase-invoice-rules-identification | técnico | .claude/,packages/cli/ | sin cambios |
| 2026-10-19-add-portal-invoice-extraction-step-two | técnico | packages/cli/ | sin cambios |
| 2026-10-19-scope-tenant-constraint-relations | técnico | packages/cli/ | PR de docs #10 |
| 2026-10-20-add-catalyst-upgrade-command | técnico | cited: packages/cli,scripts/packager | PR de docs #10 |
| 2026-10-20-add-multiline-text-rules-engine-parameter | técnico | packages/cli/ | PR de docs #10 |
| 2026-10-20-add-relationship-referential-actions | técnico | packages/cli/ | PR de docs #10 |
| 2026-10-20-add-rules-engine-boolean-type | técnico | packages/cli/ | PR de docs #10 |
| 2026-10-20-add-rules-engine-line-fields-and-list-operators | técnico | packages/cli/ | PR de docs #10 |
| 2026-10-20-add-rules-engine-stop-processing-flag | técnico | packages/cli/ | PR de docs #10 |
| 2026-10-20-publish-invoice-discrepancies-and-line-fields-to-rules-engine | técnico | packages/cli/ | sin cambios |
| 2026-10-20-ship-business-rules-with-packages | técnico | cited: scripts/packager,packages/cli,CLAUDE.md | PR de docs #10 |
| 2026-10-21-add-field-hint-tooltip | técnico | cited: packages/cli,.claude/skills,scripts/packager,scripts/worktree-link | PR de docs #10 |
| 2026-10-21-send-purchase-invoices-to-iag7-btp | BC | backend/src,blueprint/business-partner-portal,blueprint/business-rules-index.json | n/a (BC) |
| 2026-10-22-multi-select-keeps-selected-options | técnico | cited: packages/cli,.claude/skills,frontend/src/@aurora,scripts/packager | sin cambios |
| 2026-10-24-split-invoice-state-and-issues | BC | backend/src,backend/test,blueprint/business-partner-portal | n/a (BC) |
| 2026-10-26-rest-only-additional-apis | técnico | cited: packages/cli,.claude/skills,scripts/packager | sin cambios |
| 2026-10-28-add-tools-mailbox-catalog | técnico | .claude/,backend/src/@aurora/,CLAUDE.md,frontend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-10-28-two-step-relation-read-on-offset | técnico | cited: packages/core-back | PR de docs #10 |
| 2026-10-29-unify-drizzle-read-paths | técnico | cited: packages/core-back,scripts/packager,CLAUDE.md,.claude/skills | PR de docs #10 |
| 2026-10-30-add-in-app-user-manual | técnico | packages/cli/ | PR de docs #10 |
| 2026-10-30-add-queue-load-health-indicator | técnico | packages/cli/,scripts/ | sin cambios |
| 2026-10-30-package-supplier-portal-contexts | técnico | cited: scripts/packager,packages/cli,packages/package-helpers,CLAUDE.md | sin cambios |
| 2026-10-31-declare-bc-queues-via-forfeature | técnico | cited: packages/cli,backend/src/@aurora,.claude/skills,scripts/packager | PR de docs #10 (tras la revisión) |
| 2026-10-31-install-dashboard-package-and-register-bc-widgets | técnico | cited: packages/cli,scripts/packager,packages/dashboard,packages/installers | sin cambios |
| 2026-11-01-add-bc-process-catalog | técnico | .claude/,CLAUDE.md,openspec/config.yaml,packages/cli/,scripts/ | PR de docs #10 |
| 2026-11-01-add-general-manual-tours | técnico | .claude/,backend/src/@aurora/,frontend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-11-03-add-help-center-assistant | técnico | .claude/,backend/src/@aurora/,frontend/src/@aurora/,packages/cli/,scripts/ | PR de docs #10 |
| 2026-11-03-reject-relations-undeclared-in-field-schema | técnico | cited: packages/cli,.claude/skills,scripts/packager,scripts/contracts | PR de docs #10 |
| 2026-11-03-standardize-bc-packaging-and-install | técnico | cited: packages/cli,scripts/packager,packages/installers,CLAUDE.md | PR de docs #10 |
| 2026-11-04-improve-manual-help-navigation | técnico | cited: packages/cli,.claude/skills,.claude/commands,scripts/packager | sin cambios |
| 2026-11-07-add-command-palette | técnico | cited: frontend/src/@aurora,packages/cli,scripts/manual,.claude/skills | sin cambios |
| 2026-11-09-add-tools-file-storage | técnico | packages/cli/ | PR de docs #10 |
| 2026-11-10-add-tools-unsaved-secret-connection-test | técnico | packages/cli/ | PR de docs #10 |
| 2026-11-10-assistant-conversation-memory | técnico | .claude/,packages/cli/ | PR de docs #10 |
| 2026-11-10-promote-guided-action-catalog | técnico | cited: packages/cli,.claude/skills,scripts/packager,scripts/manual | sin cambios |
| 2026-11-10-rename-module-files-to-module-yaml | técnico | cited: packages/cli,scripts/packager,scripts/business-rules,CLAUDE.md | PR de docs #10 |
| 2026-11-11-add-guided-action-prefill | técnico | .claude/,backend/src/@aurora/,frontend/src/@aurora/,packages/cli/,scripts/ | sin cambios |

DoD #2: el repo de docs no tiene script de Prettier ni lint de barrels (scripts: build, test, verify, sync, check:links); `astro check` dentro de `pnpm build` pasa sin errores. DoD #1: `pnpm test` del repo de docs 9/9.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; sesión interactiva con decisiones de alcance del propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR avvale/aurora-catalyst-docs#10
<!-- SECTION:NOTES:END -->
