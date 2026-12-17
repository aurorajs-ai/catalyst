---
id: T-459
title: 'Auditoría de cambios de datos: AuditingWriter transaccional e inmutable'
status: Blocked
assignee:
  - '@carlos'
created_date: '2026-11-27T18:55:22Z'
updated_date: '2026-12-17T16:50:19Z'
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
ordinal: 333001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: hasAuditing: true promete auditoría y no escribe nada; el cliente que se migra exige el historial de cambios de datos.
Evidencia: AuditingRunner está enlazado a AuditingRunnerDisabledImplementationService (backend/src/@aurora/shared.module.ts:34); la escritura es void síncrona y fuera de la transacción. El legacy se descarta (purga rota, secretos en claro, rollback roto). PRD doc-17, pieza P2.
Hecho cuando: cada escritura de una entidad con hasAuditing: true deja, en su misma transacción, un registro inmutable con actor, tenant y valores antes/después enmascarados, consultable desde la aplicación.

Test command: pnpm --filter aurora-back test src/@app/auditing/

Files to touch:
- packages/core-back/src/domain/persistence/
- packages/core-back/src/infrastructure/persistence/drizzle/
- packages/cli/src/templates/
- blueprint/auditing/
- backend/src/@app/
- backend/src/@api/auditing/
- backend/src/@aurora/shared.module.ts
- frontend/src/app/domains/admin/apps/auditing/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 AuditingRunner renombrado a AuditingWriter en core-back, plantillas del CLI y repositorios regenerados
- [ ] #2 Cada escritura de una entidad con hasAuditing: true guarda su registro en la misma transacción; un rollback no deja registro
- [ ] #3 Cada registro guarda actor, impersonatedBy y tenant leídos del contexto de petición
- [ ] #4 Los campos declarados en el YAML como excluidos o enmascarados nunca se guardan en claro, y no se guarda el body de la petición
- [ ] #5 La API de auditoría es de solo lectura: no hay crear, editar ni borrar
- [ ] #6 Existe el índice (modelName, auditableId, createdAt) para el historial de un registro
- [ ] #7 La retención es configurable y la purga borra por lotes sin cargar las filas en memoria
- [ ] #8 Hay pantallas de solo lectura con lista y detalle de valores antes y después
- [x] #9 Procesos y reglas de negocio de `auditing` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #10 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #11 Manual de `auditing` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
AC#9 (11.4): procesos de auditing — sin cambios (processes:validate OK; el registro lo escribe el sistema sin parte humana y consultarlo es una acción, no un fin de negocio). Reglas — sin cambios en las activas (br:check --branch: coincidencias por las rutas de los repositorios regenerados; las afectadas siguen como «mantiene» en la propuesta); 4 reglas nuevas BR-AUDITING-DATA-CHANGE declaradas en la propuesta, se promueven tras el archivo.

AC#11 (11.5): manual de auditing — actualizado: capítulo nuevo auditing.data-change (es, en) en c40532ea8; etiqueta Event.UPSERTED traducida en 6489f280a; manual:compile OK (742 secciones), test:manual 143/143. Sin proceso, sin acciones guiadas, sin tour ni vídeo (pantalla de solo consulta, todo genérico).

AC#10 (11.6): documentación técnica — pendiente tras archivo (PR de docs con catalyst-docs-from-spec después de /openspec-archive-change). Páginas de aurora/docs (en y es) que quedan obsoletas: concepts/backend/request-context.md (Not covered: hooks failed y escritores de arranque), guides/backend/carry-the-request-context-into-background-work.md (troubleshooting), reference/module-yaml.md (bloque auditing, pivote, hasAuditing rechazado, tipos siempre enmascarados, aurora-3.0.json), concepts/backend/module-scaffolding.md (repositorio con AuditingWriter, sin @Auditing), reference/package-manifest.md (AUDITING_ENABLED en tools), reference/glossary.md; índices si hay página nueva. Páginas nuevas: concepto de auditoría de cambios de datos y guía para auditar un módulo (con migración desde hasAuditing). En este repo: README de request-context corregido en el commit docs(core-back).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-16T19:22:17Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-459/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---
<!-- COMMENTS:END -->
