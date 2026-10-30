---
id: T-346
title: >-
  Declarar las colas de BullMQ desde cada bounded context para que el orden de
  catalyst add no importe
status: In Progress
assignee: []
created_date: '2026-10-30T18:52:00Z'
updated_date: '2026-10-30T23:44:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:queue-manager
dependencies:
  - T-170
priority: medium
type: enhancement
ordinal: 216001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Hoy los instaladores de sap-integration y business-partner-portal editan con ts-morph el registro de colas de queue-manager (@app/queue-manager/queue-registry.providers.ts, registerQueuesInQueueRegistry). Por eso queue-manager debe estar instalado antes que ellos. Propuesta: cada bounded context declara sus colas (nombre, retención, concurrencia) con un forFeature de un módulo nuevo en @aurora, como ReportEngineModule.forFeature, y queue-manager las lee al arrancar para el panel. La declaración en @aurora son solo datos: el scaffold no gana dependencias de BullMQ ni de Redis. Cada paquete con colas instala BullMQ él mismo y la conexión (BullModule.forRootAsync) sigue en queue-manager. Es un artefacto arquitectónico: pasa por /opsx:explore y por la Architectural Artifact Gate. Medir antes de diseñar: qué hace @nestjs/bullmq si un módulo registra una cola sin ningún forRootAsync.

Test command: pnpm cli:test

Files to touch:
- backend/src/@aurora/modules/
- backend/src/@app/queue-manager/
- backend/src/@api/queue-manager/
- backend/src/@config/bullmq/
- packages/cli/src/generator/packages/
- packages/cli/test/generator/packages/
- scripts/packager/backend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada bounded context con colas las declara en su propio módulo, y ningún instalador edita un fichero de queue-manager
- [ ] #2 catalyst add de sap-integration o business-partner-portal funciona antes o después de catalyst add queue-manager
- [ ] #3 El panel de queue-manager muestra las colas declaradas con su retención, y la API de carga expone su concurrencia
- [ ] #4 El scaffold de catalyst new no lleva dependencias de BullMQ ni de Redis
- [ ] #5 Un README junto al módulo de @aurora y la skill que corresponda explican cómo declara sus colas un bounded context
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-30T22:56:00Z

---

Architectural Artifact Gate: el owner dio consentimiento explícito el 2026-10-30 para crear QueueDeclarationModule en backend/src/@aurora/modules/queue-declaration/, tras leer los puntos 1-4 de design.md (change declare-bc-queues-via-forfeature). Cierra la tarea 0.1.

---

created: 2026-10-30T23:44:00Z

---

AC #3 reformulado por decisión del owner (2026-10-31): la concurrencia se expone en la API de carga y no se pinta en el panel (YAGNI; non-goal de design.md).

---
<!-- COMMENTS:END -->
