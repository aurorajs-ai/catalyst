---
id: T-460
title: Monitorización de mensajes con sistemas externos
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-27T18:55:22Z'
updated_date: '2026-12-17T19:51:26Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:auditing
milestone: m-35
dependencies:
  - T-458
documentation:
  - >-
    .backlog/docs/doc-17 -
    PRD-—-Auditoría-de-datos-y-monitorización-de-integraciones.md
priority: high
type: feature
ordinal: 334001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el cliente que se migra necesita saber qué se envió y qué se recibió en cada llamada a un sistema externo, consultable desde la aplicación; hoy no queda ningún registro.
Evidencia: HttpService (axios) en 8 ficheros y fetch en 5, sin interceptor ni log (SAP, northwind, mailbox Google/MS, proveedores de IA). OpenTelemetry descartado como captura: excluye cuerpos y usa muestreo. PRD doc-17, pieza P3 (primera pieza del integrador).
Hecho cuando: cada llamada saliente de una integración declarada queda registrada con su nivel de captura, cuerpos enmascarados y con límite, sin afectar a la llamada real, y se busca por clave de negocio.

Test command: pnpm --filter aurora-back test src/@app/auditing/

Files to touch:
- blueprint/auditing/
- backend/src/@app/auditing/
- backend/src/@api/auditing/
- backend/src/@aurora/
- frontend/src/app/domains/admin/apps/auditing/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada llamada saliente por HttpService o fetch de una integración declarada queda registrada con sistema, método, URL, estado, duración, error, actor, tenant y correlation-id
- [ ] #2 El nivel de captura (metadatos o payload) se declara por integración; sin declaración no se captura nada
- [ ] #3 Con nivel payload se guardan los cuerpos de petición y respuesta, con cabeceras sensibles enmascaradas y un límite de tamaño por cuerpo
- [ ] #4 Cada mensaje admite una clave de negocio opcional, buscable desde la pantalla
- [ ] #5 Un fallo al escribir el registro nunca rompe ni retrasa la llamada real
- [ ] #6 La retención es configurable
- [ ] #7 Hay pantallas de solo lectura: lista, detalle y búsqueda por clave de negocio
- [ ] #8 Ningún campo ni estado existe solo para las piezas futuras del PRD (P4–P8)
- [ ] #9 Procesos y reglas de negocio de `auditing` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #10 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #11 Manual de `auditing` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
