---
id: T-162
title: Endurecer y optimizar el portal para el volumen real
status: To Do
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-28 10:46'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-21
dependencies:
  - T-161
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: low
type: chore
ordinal: 40001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la Fase 2 del PRD IAG7 reserva 16 h de hardening y optimización de volumen. Su contenido sale de los problemas medidos en la Fase 1 y en la validación de volumen, no de una lista previa.
Evidencia: PRD IAG7 sección 5.3.
Hecho cuando: cada problema medido en producción o en la validación de volumen tiene su arreglo.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La lista de problemas medidos está escrita en esta tarea antes de empezar, cada uno con su evidencia
- [ ] #2 Cada arreglo tiene la medición de antes y de después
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
## Entorno de medición heredado de T-161 (2026-10-28)

El banco de carga está en `backend/test/load/` (instrucciones en `backend/test/load/README.md`). Siguen activos, a propósito, para reutilizarlos aquí:

- Redis desechable: contenedor `aurora-redis-load`, puerto 6390.
- Copia de la base de datos: `aurora-catalyst-dev_load`, en el contenedor `aurora-prostgres`.

Medir (desde `backend/`):

```
DATABASE_SCHEMA=aurora-catalyst-dev_load REDIS_PORT=6390 LOAD_INVOICE_COUNT=60000 pnpm exec vitest run --config ./vitest.config.load.ts purchase-invoice-list
DATABASE_SCHEMA=aurora-catalyst-dev_load REDIS_PORT=6390 pnpm exec vitest run --config ./vitest.config.load.ts document-extraction-queue
```

Los resultados quedan en `backend/test/load/results/*.json` (ignorados por git): sirven como medición de antes y de después del criterio #2. Las mediciones de partida y los dos problemas medidos (búsqueda de texto libre y página profunda, más de 1,4 s con 60 000 facturas) están en las notas de T-161.

Si `main` ha avanzado con migraciones, la copia queda desfasada: recréala antes de medir. Para liberar el entorno al terminar:

```
docker stop aurora-redis-load
docker exec aurora-prostgres dropdb -U aurora-user --if-exists aurora-catalyst-dev_load
```
<!-- SECTION:NOTES:END -->
