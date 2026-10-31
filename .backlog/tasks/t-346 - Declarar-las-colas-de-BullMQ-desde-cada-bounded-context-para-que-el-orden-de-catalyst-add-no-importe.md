---
id: T-346
title: >-
  Declarar las colas de BullMQ desde cada bounded context para que el orden de
  catalyst add no importe
status: Done
assignee: []
created_date: '2026-10-30T18:52:00Z'
updated_date: '2026-10-31T01:15:00Z'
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
- [x] #1 Cada bounded context con colas las declara en su propio módulo, y ningún instalador edita un fichero de queue-manager
- [x] #2 catalyst add de sap-integration o business-partner-portal funciona antes o después de catalyst add queue-manager
- [x] #3 El panel de queue-manager muestra las colas declaradas con su retención, y la API de carga expone su concurrencia
- [x] #4 El scaffold de catalyst new no lleva dependencias de BullMQ ni de Redis
- [x] #5 Un README junto al módulo de @aurora y la skill que corresponda explican cómo declara sus colas un bounded context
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
## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #601
<!-- SECTION:NOTES:END -->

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

created: 2026-10-31T00:25:00Z

---

Evidencia de los criterios (rama task/T-346, change declare-bc-queues-via-forfeature):
- #1: sap-queue.module.ts y business-partner-portal-queue.module.ts llaman a QueueDeclarationModule.forFeature; registerQueuesInQueueRegistry eliminado (rg vacío en packages/cli/src y test); tests back-installers-sap-integration.test.ts:142 y back-installers-business-partner-portal.test.ts:287.
- #2: tests de los dos órdenes de instalación (sap :156, BPP :301); BullModule.forRoot es global, medido con un probe en los dos órdenes de imports.
- #3: retención en QueueManagerQueueSummary.retention y queue-detail.component.ts:270-272; concurrencia en la instantánea de carga (graphql.ts concurrency); queue-registry.spec.ts cubre nombres, retención y concurrencia en los dos órdenes.
- #4: el espejo de la aplicación no lleva bullmq, @nestjs/bullmq, @bull-board/api ni ioredis; @config/bullmq/index.ts = export {}; el módulo queue-declaration no importa BullMQ (queue-declaration.module.spec.ts).
- #5: backend/src/@aurora/modules/queue-declaration/README.md; catalyst-cross-bounded-context-ports/SKILL.md:241 y catalyst-project-structure/SKILL.md:379.
Verificación: spec conformity (8.1), judgment-day con dos jueces APPROVED (0 hallazgos), /code-review high (1 hallazgo verificado y corregido). Tests tras integrar main: backend acotado 177/177, pnpm cli:test 5098 passing (lint 0 errores), test:packager 450/450, br:validate válido, espejo del packager sin deriva.

---

created: 2026-10-31T00:45:00Z

---

PR abierto: https://github.com/avvale/aurora-catalyst/pull/598

---

created: 2026-10-31T01:11:00Z

---

PR #598 fusionado. Archivo del change y sincronización de specs: https://github.com/avvale/aurora-catalyst/pull/601

---

created: 2026-10-31T01:15:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
