---
id: T-459
title: 'Auditoría de cambios de datos: AuditingWriter transaccional e inmutable'
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-27T18:55:22Z'
updated_date: '2026-12-18T08:00:41Z'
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
- [x] #1 AuditingRunner renombrado a AuditingWriter en core-back, plantillas del CLI y repositorios regenerados
- [x] #2 Cada escritura de una entidad con hasAuditing: true guarda su registro en la misma transacción; un rollback no deja registro
- [x] #3 Cada registro guarda actor, impersonatedBy y tenant leídos del contexto de petición
- [x] #4 Los campos declarados en el YAML como excluidos o enmascarados nunca se guardan en claro, y no se guarda el body de la petición
- [x] #5 La API de auditoría es de solo lectura: no hay crear, editar ni borrar
- [x] #6 Existe el índice (modelName, auditableId, createdAt) para el historial de un registro
- [x] #7 La retención es configurable y la purga borra por lotes sin cargar las filas en memoria
- [x] #8 Hay pantallas de solo lectura con lista y detalle de valores antes y después
- [x] #9 Procesos y reglas de negocio de `auditing` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #10 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #11 Manual de `auditing` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
AC#9 (11.4): procesos de auditing — sin cambios (processes:validate OK; el registro lo escribe el sistema sin parte humana y consultarlo es una acción, no un fin de negocio). Reglas — sin cambios en las activas (br:check --branch: coincidencias por las rutas de los repositorios regenerados; las afectadas siguen como «mantiene» en la propuesta); 4 reglas nuevas BR-AUDITING-DATA-CHANGE declaradas en la propuesta, se promueven tras el archivo.

AC#11 (11.5): manual de auditing — actualizado: capítulo nuevo auditing.data-change (es, en) en c40532ea8; etiqueta Event.UPSERTED traducida en 6489f280a; manual:compile OK (742 secciones), test:manual 143/143. Sin proceso, sin acciones guiadas, sin tour ni vídeo (pantalla de solo consulta, todo genérico).

AC#10 (11.6): documentación técnica — pendiente tras archivo (PR de docs con catalyst-docs-from-spec después de /openspec-archive-change). Páginas de aurora/docs (en y es) que quedan obsoletas: concepts/backend/request-context.md (Not covered: hooks failed y escritores de arranque), guides/backend/carry-the-request-context-into-background-work.md (troubleshooting), reference/module-yaml.md (bloque auditing, pivote, hasAuditing rechazado, tipos siempre enmascarados, aurora-3.0.json), concepts/backend/module-scaffolding.md (repositorio con AuditingWriter, sin @Auditing), reference/package-manifest.md (AUDITING_ENABLED en tools), reference/glossary.md; índices si hay página nueva. Páginas nuevas: concepto de auditoría de cambios de datos y guía para auditar un módulo (con migración desde hasAuditing). En este repo: README de request-context corregido en el commit docs(core-back).

4.2/4.3 (SchemaStore): decisión del usuario 2026-12-17 — la PR a SchemaStore se abre DESPUÉS de publicar la CLI con T-459, para que el editor de los proyectos instalados no marque hasAuditing como error. Rama local feat/aurora-3.0 del repo schema (commit 75790c9, sin push). Comando: npm run publish:schemastore -- --version=3.0 --make-default, y --open-pr solo con aprobación. 4.3 (verificación del fetch) espera a esa PR.

Evidencia AC#1–#8 (2026-12-17):
- AC#1: 0 referencias a AuditingRunner en core-back, plantillas y backend; puerto en packages/core-back/src/domain/persistence/auditing-writer.ts, usado por drizzle-auditing-agent.ts.
- AC#2: backend/test/acceptance/auditing/data-change-atomicity.e2e-spec.ts (rollback sin registro); pivotes y valores de campos personalizados en data-change-pivot-links y fixture/custom-field-value-auditing.
- AC#3: data-change-identity.e2e-spec.ts y data-change-token-grant-identity.e2e-spec.ts; hooks failed de workers con runFromJob (b2b5cacfc).
- AC#4: data-change-masking.e2e-spec.ts; bloque auditing { isActive, excludedFields, maskedFields } (YAML), tipos secret/password/encrypted siempre [masked]; sin captura del body (@Auditing() eliminado).
- AC#5: blueprint/auditing/data-change.module.yaml excludedOperations (create, createBatch, delete, deleteById, update…); data-change-read-only.e2e-spec.ts.
- AC#6: índice auditing_data_change_model_auditable_created en auditing-drizzle-data-change.schema.ts:36.
- AC#7: clave auditing.retentionDays sembrada (auditing.seed.ts); auditing-data-change-retention.service.ts borra por lotes con DELETE … WHERE id IN (subconsulta) y pg_try_advisory_xact_lock; data-change-retention.e2e-spec.ts.
- AC#8: frontend/.../auditing/data-change (lista, detalle de solo lectura, data-change-values con antes/después); manual auditing.data-change.
Verificación: judgment-day APPROVED (3 rondas, dos jueces) + /code-review high (1 hallazgo verificado, arreglado en 405d68774, rejuicio APPROVED).

## Registro de ejecución

- **Modo:** supervisada — tier:complex con cambios en core-back y en el contrato de generación del CLI
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #873

4.2: PR a SchemaStore abierta tras publicar catalyst-cli 7.0.0 — https://github.com/SchemaStore/schemastore/pull/6909 (rama carlospalacin:feat/aurora-3.0-schema; strict mode OK). 4.3: la verificación del fetch de la URL 3.0 espera al merge de SchemaStore.

Archivo: openspec/changes/archive/2026-12-17-add-transactional-data-auditing (specs sincronizadas). /business-rules:promote: promovidas BR-AUDITING-DATA-CHANGE-001..005 (active, blocking) en blueprint/auditing/business-rules/data-change.md; mantiene BR-TOOLS-ASSISTANT-CONVERSATION-001, BR-TOOLS-KEY-VALUE-001, BR-TOOLS-MAILBOX-001, BR-OAUTH-CREDENTIAL-006. Fusionado en PR #874 (312b17b71).

AC#10: documentación técnica actualizada con catalyst-docs-from-spec — PR de docs https://github.com/aurorajs-ai/docs/pull/51 (concepto data-change-auditing, guía audit-a-module, y request-context, module-yaml, module-scaffolding, package-manifest, glossary). Pendiente: actualizar en module-yaml la mención a la PR de SchemaStore #6909 cuando se fusione, y 4.3 (fetch de la URL 3.0).

DoD #2: Prettier aplicado en PR #875 (10 ficheros escritos a mano de #873 y 2 copias del scaffold). Quedan fuera los generados (graphql.ts, snapshot.json, @bridges/providers/index.ts). Barrels: solo avisos HR-BARRELS-005. Blocked del 2026-12-16 = falso huérfano del reconciliador; la sesión seguía activa.

## Registro de ejecución

- **Modo:** supervisada — tier:complex con cambio en packages/core-back (SUPERVISED_ONLY_PATHS)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: judgment-day
- **Arreglos posteriores al merge:** PR #875 (formato Prettier, DoD #2)
- **Intervenciones humanas:** desconocido — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #873
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-16T19:22:17Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-459/, y con updated_date de hace 24.1h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---

created: 2026-12-18T08:00:41Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
