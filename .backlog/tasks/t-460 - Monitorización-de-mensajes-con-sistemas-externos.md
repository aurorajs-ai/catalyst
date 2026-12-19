---
id: T-460
title: Monitorización de mensajes con sistemas externos
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-27T18:55:22Z'
updated_date: '2026-12-19T09:55:29Z'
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
- [x] #1 Cada llamada saliente por HttpService o fetch de una integración declarada queda registrada con sistema, método, URL, estado, duración, error, actor, tenant y correlation-id
- [x] #2 El nivel de captura (metadatos o payload) se declara por integración; sin declaración no se captura nada
- [x] #3 Con nivel payload se guardan los cuerpos de petición y respuesta, con cabeceras sensibles enmascaradas y un límite de tamaño por cuerpo
- [x] #4 Cada mensaje admite una clave de negocio opcional, buscable desde la pantalla
- [x] #5 Un fallo al escribir el registro nunca rompe ni retrasa la llamada real
- [x] #6 La retención es configurable
- [x] #7 Hay pantallas de solo lectura: lista, detalle y búsqueda por clave de negocio
- [x] #8 Ningún campo ni estado existe solo para las piezas futuras del PRD (P4–P8)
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
Evidencia de los criterios (rama task/T-460, change add-http-communication-monitoring):
- #1: adaptador auditing-http-monitor (axios + fetch) y builder http-communication-record.function.ts; specs del adaptador axios/fetch/business-key y e2e test/acceptance/auditing (66 tests).
- #2: HttpMonitorDeclaration { system, level METADATA|PAYLOAD } por integración (sap, northwind, google, microsoft-graph, anthropic, openai); un cliente no monitorizado nunca registra (no hay interceptor global).
- #3: http-communication-body.function.ts (enmascarado por clave antes de truncar a 64 KiB; >8 MiB solo tamaño; regla fail-closed) y cabeceras sensibles enmascaradas; specs del body.
- #4/#7: campo businessKey (withBusinessKey); pantallas de solo lectura lista/detalle, búsqueda solo por businessKey (http-communication.columns.spec.ts); verificado en Chrome.
- #5: captura fuera del camino del llamante (setImmediate en axios, clon desacoplado en fetch) y buffer en memoria con insert por lotes sin await; specs "the caller gets the response before the record is built".
- #6: clave key-value auditing.httpCommunication.retentionDays (30 por defecto) y purga diaria; specs del servicio de retención.
- #8: el YAML no lleva campos de P4–P8 (revisado en la conformidad 11.1).
- #9: /processes:check: sin cambios (auditing no tiene processes.yaml; bpp, sap-integration y tools solo cambian el cliente HTTP, ningún recorrido de usuario). /business-rules:check: sin cambios en reglas existentes (45 reglas por paths revisadas; BR-TOOLS-MAILBOX-001/006 se cumplen: client_secret y tokens enmascarados, Google a METADATA). Reglas nuevas BR-AUDITING-HTTP-COMMUNICATION declaradas en la propuesta, se promueven tras el archivo.
- #11: manual actualizado: blueprint/auditing/manual/{es,en}/http-communication.md (pnpm manual:compile OK).
- Verificación: judgment-day APPROVED; /code-review high con 1 hallazgo documentado (D3 y catalyst-tools); /security-review sin hallazgos; suite unitaria backend 9419 tests OK; e2e completa: los 14 fallos de 4 ficheros fallan igual en origin/main.
- Pendiente: #10 se cierra tras el archivo con catalyst-docs-from-spec (modo B). Tareas 6.4/7.4 (prueba con credenciales reales) sin marcar.

#10 pendiente tras archivo (catalyst-docs-from-spec, revisión en modo A). Páginas de docs desactualizadas (EN+ES): reference/package-manifest.md (fila HTTP_MONITORING_ENABLED), concepts/backend/data-change-auditing.md (agregado hermano y clave auditing.httpCommunication.retentionDays), concepts/backend/mailbox.md (fetch monitorizado), concepts/backend/module-scaffolding.md y concepts/backend/cross-bounded-context-ports.md (contrato AUDITING_HTTP_MONITOR), índices concepts/guides. Páginas nuevas: concepts/backend/http-communication-monitoring.md y guides/backend/monitor-an-http-integration.md.

PR abierta: https://github.com/aurorajs-ai/catalyst/pull/896. Tareas 6.4 y 7.4 verificadas con credenciales reales en la app del worktree (SAP, northwind, Microsoft 365, Anthropic).

## Registro de ejecución

- **Modo:** supervisada — tier:complex con SDD obligatorio y prueba con credenciales reales de sistemas externos
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #896, PR #898

Cierre SDD: change archivado como 2026-12-19-add-http-communication-monitoring; spec principal auditing-http-communication creada. /business-rules:promote: promovidas BR-AUDITING-HTTP-COMMUNICATION-001..005 (activas); mantiene sin cambios BR-TOOLS-MAILBOX-001/006, BR-TOOLS-ASSISTANT-CONVERSATION-001, BR-TOOLS-ASSISTANT-USAGE-001, BR-NORTHWIND-SHIPMENT-003, BR-SAP-PULL-SOURCE-001. PR de cierre: https://github.com/aurorajs-ai/catalyst/pull/898. Pendiente: #10 (docs técnicas).

#10: documentación técnica actualizada en https://github.com/aurorajs-ai/docs/pull/53 (2 páginas nuevas y 6 actualizadas, EN+ES; pnpm verify en verde). Nombres de sistema comprobados contra el código.

DoD: tests acotados en verde (2141 unitarios, 80 e2e de auditing+mailbox) y CI en verde en PR #896 y #898. Barrels: el hook de pre-commit los valida en cada commit. Prettier --check sobre los ficheros de la PR #896: frontend limpio; en backend fallan graphql.ts, @aurora/modules/index.ts y @bridges/providers/index.ts, que ya fallaban antes de la PR, y snapshot.json, que genera drizzle-kit.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-18T23:30:19Z

---

PR mergeado: tarea completada.

---

created: 2026-12-18T23:50:31Z

---

Done escrito a mano revertido a In Progress: la rama task/T-460 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-12-19T08:50:21Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
