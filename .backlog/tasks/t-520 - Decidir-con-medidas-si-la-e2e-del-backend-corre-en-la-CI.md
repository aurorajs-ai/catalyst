---
id: T-520
title: Decidir con medidas si la e2e del backend corre en la CI
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-21T08:07:05Z'
updated_date: '2026-12-21T12:07:06Z'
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
- [x] #3 Propuesta presentada al dueño con disparo (cada PR, periódico o ninguno) y coste; el job solo se crea con su consentimiento explícito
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
Medición (2026-12-21, origin/main 58d59081b9):
- #1: el backend arranca sobre un Postgres 18 vacío con DATABASE_MIGRATE_ON_BOOT=true (113 tablas, app.e2e-spec 4/4). El arranque solo CARGA las migraciones y procedimientos de tools (is_active=f): sin la secuencia y el trigger de invoice_number fallan 6 ficheros business-partner-portal/purchase-invoice* (23502 NOT NULL). Tras aplicar sus up_script con psql, e2e completa 79/79. La migración 0002_backfill_custom_field_group_entity_types falla en base vacía (la tabla tools_custom_field_group_entity ya no existe): un run-scripts con todas activas aborta el lote.
- #2: PR #36 (workflow temporal), run 50775475624. Runner: 4 vCPU / 16 GB (repo público). Job completo con workers=2: 5 min 31 s (e2e 4 min 7 s, 1183 tests en verde). Con workers=1: 8 min 49 s (e2e 7 min 22 s). Variación entre runs: workers=2 dio 339 s en el run 50774155800. El job necesita: Postgres y Redis como service containers, claves OAuth generadas con openssl, STORAGE_ACCOUNT_SIGNING_SECRET aleatorio, ANTHROPIC_API_KEY de relleno y ~18 variables de entorno no secretas.

Corrección del criterio 2: el runner medido tiene 4 vCPU y 16 GB (el repo es público desde 2026-12-20), no 2 vCPU y 7,9 GB.

Criterio 3: propuesta presentada el 2026-12-21. El dueño aprobó un job en cada PR de backend (unos 5,5 min; minutos gratuitos en un repo público) y borrar la migración 0002_backfill_custom_field_group_entity_types, que no puede ejecutarse nunca: la migración Drizzle 20260720094932 borra antes la tabla pivote que lee. Creado .github/workflows/back-e2e-tests.yml (commit eb3b04302f); 0002 borrada (commit 8e3c8a8f16).

DoD: run 50791868552 de la PR #36, job back e2e en verde en 4 min 41 s: 79 ficheros pasan y 1 se salta, 1183 tests pasan, e2e de 202 s con --maxWorkers=2; los scripts de tools se aplican sin fallo. Prettier pasa en el workflow. El lint de barrels no aplica: el diff no tiene TypeScript. PR #36 abierta contra main.

## Registro de ejecución
- Modo: supervisada
- Resultado intento 1: PR #36 lista para revisión; Done al fusionarla
- Rondas: 0 — sin judgment-day; la verificación es el run real de la CI
- Arreglos: 3 runs rojos de medición por configuración del job (variables de arranque, ANTHROPIC_API_KEY, STORAGE_ACCOUNT_SIGNING_SECRET)
- Intervenciones: 4 decisiones del dueño (cerrar T-519, subir el workflow de medición, crear el job permanente, borrar 0002)
- Fallos de entorno: ninguno
- Tiempo de ciclo: desconocido
- Fuente: PR #36
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-21T12:07:06Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
