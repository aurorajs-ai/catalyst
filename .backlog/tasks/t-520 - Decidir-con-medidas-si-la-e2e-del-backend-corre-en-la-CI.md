---
id: T-520
title: Decidir con medidas si la e2e del backend corre en la CI
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-21T08:07:05Z'
updated_date: '2026-12-21T10:09:16Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:harness
milestone: m-33
dependencies:
  - T-519
references:
  - T-518
  - T-519
priority: low
type: spike
ordinal: 392001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la e2e del backend no corre en la CI (`app-unit-tests.yml` la excluye: necesita PostgreSQL, y `queue-manager` necesita Redis). Sus fallos solo se ven cuando alguien la lanza a mano en local.

Evidencia: el falso rojo de login por la clave `iam.twoFactor.required` vivió de T-279 (2026-10-17) a T-518 (2026-12-20) y solo se detectó en ejecuciones locales. Una e2e completa en local tarda 76–85 s con --maxWorkers=4.

Hecho cuando: hay una decisión medida sobre si se añade un job de e2e a la CI, y con qué disparo (cada PR o periódico).

Alcance: medir antes de proponer. Un job nuevo de CI es un artefacto arquitectónico: no se crea sin el consentimiento explícito del dueño (Architectural Artifact Gate).

Test command: pnpm --filter aurora-back test:e2e
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Medido si el backend arranca sobre un Postgres vacío aplicando todas las migraciones, con el resultado y el error si falla
- [x] #2 Medida la duración de la e2e completa en el runner de la CI (2 vCPU / 7,9 GB) con Postgres y Redis como service containers
- [ ] #3 Propuesta presentada al dueño con disparo (cada PR, periódico o ninguno) y coste; el job solo se crea con su consentimiento explícito
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Medición (2026-12-21, origin/main 58d59081b9):
- #1: el backend arranca sobre un Postgres 18 vacío con DATABASE_MIGRATE_ON_BOOT=true (113 tablas, app.e2e-spec 4/4). El arranque solo CARGA las migraciones y procedimientos de tools (is_active=f): sin la secuencia y el trigger de invoice_number fallan 6 ficheros business-partner-portal/purchase-invoice* (23502 NOT NULL). Tras aplicar sus up_script con psql, e2e completa 79/79. La migración 0002_backfill_custom_field_group_entity_types falla en base vacía (la tabla tools_custom_field_group_entity ya no existe): un run-scripts con todas activas aborta el lote.
- #2: PR #36 (workflow temporal), run 50775475624. Runner: 4 vCPU / 16 GB (repo público). Job completo con workers=2: 5 min 31 s (e2e 4 min 7 s, 1183 tests en verde). Con workers=1: 8 min 49 s (e2e 7 min 22 s). Variación entre runs: workers=2 dio 339 s en el run 50774155800. El job necesita: Postgres y Redis como service containers, claves OAuth generadas con openssl, STORAGE_ACCOUNT_SIGNING_SECRET aleatorio, ANTHROPIC_API_KEY de relleno y ~18 variables de entorno no secretas.
<!-- SECTION:NOTES:END -->
