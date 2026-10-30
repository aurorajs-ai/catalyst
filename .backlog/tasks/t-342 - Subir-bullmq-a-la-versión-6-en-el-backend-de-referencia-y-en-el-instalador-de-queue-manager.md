---
id: T-342
title: >-
  Subir bullmq a la versión 6 en el backend de referencia y en el instalador de
  queue-manager
status: Done
assignee: []
created_date: '2026-10-30T11:36:00Z'
updated_date: '2026-10-30T22:06:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:queue-manager
dependencies:
  - T-170
priority: low
ordinal: 213001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el backend de referencia y el instalador de queue-manager usan bullmq 5 (backend/package.json:59, ^5.79.0). La versión latest en npm es la 6.5.1 y la rama 5 solo recibe parches (dist-tag release-v5.x). Con la 6, el portal no compila: Queue.client ya no existe en el tipo (business-partner-portal-purchase-invoice-archive-notice-guard.service.ts:43 y :70, TS2339).
Evidencia: prueba de arranque de T-170 (2026-10-30). Un catalyst add queue-manager sin versión instaló bullmq 6.5.1 y el backend falló. T-170 fija el instalador a ^5.79.0 y @bull-board/api ^8.0.1, las versiones de referencia. @nestjs/bullmq y @bull-board/api ya aceptan bullmq ^6 en sus peer dependencies.
Hecho cuando: el backend de referencia y el instalador de queue-manager usan bullmq 6, el backend compila y sus pruebas pasan, y una aplicación creada con catalyst new y los paquetes de queue-manager, sap-integration y business-partner-portal compila con la 6.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 backend/package.json declara bullmq ^6 y @bull-board/api en una versión compatible con la 6
- [x] #2 Los dos usos de Queue.client del guard de avisos de archivado usan la API de la 6 y sus pruebas pasan
- [x] #3 Las colas y los workers de sap-integration y business-partner-portal pasan sus pruebas con la 6
- [x] #4 El instalador de queue-manager fija las mismas versiones que backend/package.json y su prueba lo comprueba
- [x] #5 scaffold-build-check.yml pasa en verde con la 6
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
Evidencia (commit 81ab4ae4d, rama task/T-342):
- AC1: backend/package.json:63 bullmq ^6.5.1 (6.5.2 es más nueva que minimumReleaseAge); :39 @bull-board/api ^9.10.5, peer bullmq ^5.56.0 || ^6.0.0. La 8.0.1 llamaba a queue.client al ejecutarse.
- AC2: guard de avisos :43 y :70 usan queue.getBackend().client; el mock de la prueba se cambió primero y 4 pruebas fallaron (rojo) antes del cambio.
- AC3: pnpm --filter aurora-back test: 607 ficheros, 7200 pruebas en verde con --frozen-lockfile; el juez no encontró APIs solo de la v5 en sap-integration ni en business-partner-portal.
- AC4: installers/queue-manager.ts:17 instala bullmq@^6.5.1 y @bull-board/api@^9.10.5; back-installers-queue-manager.test.ts:116-124 lo comprueba (rojo observado). pnpm cli:test: 5095 en verde; test:packager: 450 en verde.
- Revisión: judgment-day (1 juez) APROBADO; /code-review medium: 1 comentario corregido (sap-sync-worker cita bullmq@6.5.1), el resto refutado o teórico.
- Nota: el lockfile resuelve dos variantes de drizzle-orm (backend con el peer valibot que trae @bull-board/api 9, core-back sin él). tsc y las pruebas pasan con dos copias; pnpm dedupe no lo unifica.

Corrección (commit 428cc0173): CI tumbó core-back, core-front y cli tests en la guarda pnpm test:peer-singleton ([DUPLICATED] drizzle-orm). @bull-board/api 9.10.x depende de valibot, peer opcional de drizzle-orm. Se fija ~9.9.0 en backend/package.json:39 y en installers/queue-manager.ts (9.9.0: sin valibot, usa getBackend(), peer bullmq ^5.56.0 || ^6.0.0). Lockfile rehecho desde main: una sola copia de drizzle-orm. test:peer-singleton 34/0, backend 7200 en verde, cli:test 5095, test:packager 450. Re-juicio acotado: APROBADO sin hallazgos. La nota anterior sobre las dos variantes de drizzle-orm queda superada.

AC5: Scaffold build check en verde en la PR #595 con bullmq 6.5.1 y @bull-board/api 9.9.0 (todos los workflows en verde). PR mergeada 2026-10-30 (98738ca56).

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; sesión interactiva con /task T-342
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** red
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #595
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-30T22:05:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
