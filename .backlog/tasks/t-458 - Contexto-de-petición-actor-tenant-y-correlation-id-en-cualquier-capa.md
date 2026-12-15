---
id: T-458
title: 'Contexto de petición: actor, tenant y correlation-id en cualquier capa'
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-27T18:55:21Z'
updated_date: '2026-12-14T22:56:31Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
milestone: m-35
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-17 -
    PRD-—-Auditoría-de-datos-y-monitorización-de-integraciones.md
priority: high
type: feature
ordinal: 332001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el interceptor de llamadas salientes (P3) y el escritor de auditoría (P2) no tienen acceso a la petición entrante; los workers, schedulers y listeners no tienen ningún contexto. Sin actor, tenant ni correlation-id no hay auditoría útil.
Evidencia: no existe AsyncLocalStorage ni correlation-id en backend/src ni en packages/core-back/src; add-biller-billing-run-pipeline/design.md (D9) documenta que los procesos en segundo plano no tienen auditing meta. PRD doc-17, pieza P1.
Hecho cuando: cualquier capa lee actor, impersonatedBy, tenant y correlation-id del contexto de la petición o del proceso, sin pasarlos por parámetro.

Test command: pnpm --filter @aurorajs.dev/core-back test

Files to touch:
- packages/core-back/src/
- backend/src/@aurora/
- backend/src/main.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe un contexto asíncrono por petición con actor, impersonatedBy, tenant y correlation-id, legible desde cualquier capa sin pasarlo por parámetro
- [x] #2 Cada petición entrante REST o GraphQL tiene un correlation-id
- [x] #3 Los workers BullMQ, schedulers y listeners tienen contexto, con un actor de sistema declarado
- [x] #4 La propuesta pasa la Architectural Artifact Gate con consentimiento explícito del humano
- [x] #5 Procesos y reglas de negocio de `framework` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Criterio #5 (rama task/T-458): procesos sin cambios (processes:validate y manual:compile OK; la rama no toca pantallas ni blueprint/). Reglas de negocio sin cambios: br:check --branch empareja 85 reglas por ruta; ninguna cambia de comportamiento (proposal.md: 5 'mantiene').

Evidencia de criterios (rama task/T-458):
- #1: fachada RequestContext en packages/core-back/src/domain/request-context/request-context.ts (run, lecturas que lanzan fuera de contexto, setIdentity); el guard JWT rellena actor/impersonatedBy/tenants. core-back 71 ficheros / 1283 tests en verde.
- #2: RequestContextMiddleware (forRoutes '*') compuesto en CoreModule; e2e request-context 9/9 cubre REST, REST público y GraphQL (cabecera x-correlation-id o UUID generado y devuelto).
- #3: 8 productores con toJobData, 2 job schedulers con toScheduledJobData, 10 workers con runFromJob; @WithSystemContext en los 6 @Cron/@Interval; los listeners heredan por emit. Backend unit 694 ficheros / 8911 tests en verde.
- #4: consentimiento explícito del humano a la gate (fachada, middleware, helper de encolado, convención de contexto).
- #5: procesos y reglas sin cambios (nota anterior).
- judgment-day: ronda 1 con 4 hallazgos verificados y corregidos (sobre perdido en updateData del paso 2, fixture, esquema e2e, JSDoc); re-juicio APPROVED.
- Despliegue: no hay producción afectada, solo entornos de calidad; sin migración de colas (decisión del humano).
- #6 queda para después del merge (catalyst-docs-from-spec tras archivar).

PR abierta: https://github.com/aurorajs-ai/catalyst/pull/856 (merge de main incluido; core-back 6.4.0, suelo ^6.4.0). DoD #3 queda pendiente del criterio #6 tras el merge.

Tras la fusión de #856: cambio archivado en openspec/changes/archive/2026-12-14-add-request-context (PR catalyst#857; spec nueva request-context, 1 requisito modificado en catalyst-nestjs-primitives). business-rules:promote: sin cambios (solo «mantiene»). Criterio #6: documentación actualizada en https://github.com/aurorajs-ai/docs/pull/44 (concepto request-context y guía de trabajo en segundo plano, EN y ES; build 230 páginas, 0 enlaces rotos). core-back 6.4.0 publicada en npm.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Contexto de petición (AsyncLocalStorage) en core-back 6.4.0: actor, impersonatedBy, tenants y correlation-id legibles desde cualquier capa. HTTP (REST y GraphQL) abre el contexto con x-correlation-id; el guard JWT escribe la identidad; BullMQ propaga un sobre obligatorio (toJobData/toScheduledJobData/runFromJob); @WithSystemContext en los 6 crons; los listeners heredan; el gateway de voz abre un contexto por turno.

Registro de ejecución:
- Código: catalyst#856 (fusionada). Archivo OpenSpec: catalyst#857 (fusionada). Docs: docs#44 (fusionada).
- core-back 6.4.0 publicada en npm; suelo del scaffold ^6.4.0.
- judgment-day: 4 hallazgos verificados y corregidos (crítico: updateData del paso 2 perdía el sobre); re-juicio APPROVED. /security-review sin hallazgos.
- Procesos y reglas de negocio: sin cambios.
- Despliegue: sin migración de colas (solo entornos de calidad afectados).
<!-- SECTION:FINAL_SUMMARY:END -->
