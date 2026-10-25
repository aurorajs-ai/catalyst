---
id: T-272
title: >-
  Migrar las colas y el monitor a BullMQ 6 con backend de PostgreSQL y retirar
  Redis
status: To Do
assignee: []
created_date: '2026-10-14 22:53'
updated_date: '2026-10-25 22:54'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:queue-manager'
milestone: m-28
dependencies:
  - T-276
references:
  - >-
    .backlog/tasks/t-271 -
    Leer-las-facturas-de-proveedor-con-un-modelo-de-Claude-con-modo-por-lotes-opcional.md
  - 'https://docs.bullmq.io/guide/postgresql'
priority: medium
type: enhancement
ordinal: 141001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las colas dependen de Redis solo para BullMQ, y Redis ya ha dado problemas en el despliegue. BullMQ 6 trae un backend de PostgreSQL que permite usar la base de datos que ya existe y quitar Redis del despliegue.
Evidencia: Redis solo lo usan las colas (la caché de NestJS es en memoria, @aurora/shared.module.ts:20). El monitor propio lee INFO de Redis (bull-board-queue-inspector.adapter.ts, REDIS_INFO_KEYS) y lo expone en queue-manager.graphql. BullMQ 6.0.0 rompe 16 APIs; en el repo afectan ioredis (pasa a peer opcional) y el contador paused (bull-board-queue-inspector.adapter.ts:107).
Hecho cuando: todas las colas y el monitor funcionan sobre PostgreSQL con BullMQ 6, y el backend arranca sin Redis.

Sin medir, primer paso del cambio: si @bull-board/api admite una cola del backend de PostgreSQL, y si @nestjs/bullmq permite pasar createPostgresBackend. Coste conocido: la cola usa su propio pg.Pool y una conexión LISTEN por worker; hay que dimensionar max_connections (ya hubo bloqueo por el pool de 10).
queue-manager se publica como paquete del CLI (packages/cli/src/templates/backend/packages/queue-manager/, scripts/packager/backend/queue-manager.mjs): el espejo se regenera, no se edita a mano.

Test command: pnpm --filter aurora-back test src/@app/queue-manager/ src/@config/bullmq/

Files to touch:
- backend/package.json
- pnpm-lock.yaml
- backend/src/@config/bullmq/
- backend/src/@api/queue-manager/
- backend/src/@app/queue-manager/
- .github/workflows/deploy-unified.yml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Se mide y queda registrado en las notas si @bull-board/api y @nestjs/bullmq funcionan con el backend de PostgreSQL de BullMQ 6, antes de cambiar código
- [ ] #2 Todas las colas del backend usan BullMQ 6 con el backend de PostgreSQL, y el esquema bullmq se crea con runMigrations al arrancar
- [ ] #3 El backend arranca y procesa jobs sin ninguna variable ni servicio de Redis
- [ ] #4 El monitor de colas muestra los contadores y los jobs desde PostgreSQL, sin consultar INFO de Redis
- [ ] #5 Los planificadores de SAP (upsertJobScheduler) y los jobs aplazados con moveToDelayed y DelayedError funcionan sobre PostgreSQL, con un test que lo demuestra
- [ ] #6 Se documenta el número de conexiones que añade la cola y el valor de max_connections necesario
- [ ] #7 El despliegue deja de levantar Redis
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
created: 2026-10-20 16:34
---
2026-10-20 (T-278): la dependencia pasa de T-271 a T-276. El job aplazado con moveToDelayed y DelayedError vive en el paso 2 de extracción (doc-12), que construyó T-276; T-271 se cierra sin merge.
---

created: 2026-10-25 22:54
---
2026-10-25: se archiva sin código. El único incidente de Redis fue un bloqueo puntual de conexión en un servidor Plesk con Redis en Docker, de causa desconocida; Plesk se retira y el despliegue pasa a Coolify + PM2. El backend de PostgreSQL de BullMQ 6 salió el 2026-07-30 y su documentación llama a Redis «the most battle-tested option»; además abre un pg.Pool y una conexión LISTEN por cola, worker y QueueEvents (9 processors y unas 8 colas hoy) sobre la base que ya sufrió el bloqueo del pool de 10. La tarea también apuntaba a .github/workflows/deploy-unified.yml, que no existe: Redis lo aprovisiona el despliegue de Coolify del CLI (packages/cli), así que retirarlo cambia el contrato de generación. Se reabre si Redis falla en Coolify.
---
<!-- COMMENTS:END -->
