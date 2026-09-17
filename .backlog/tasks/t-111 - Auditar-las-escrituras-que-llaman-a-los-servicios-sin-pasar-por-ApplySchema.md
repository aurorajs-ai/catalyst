---
id: T-111
title: Auditar las escrituras que llaman a los servicios sin pasar por @ApplySchema
status: Done
assignee: []
created_date: '2026-09-17 08:42'
updated_date: '2026-09-17 21:27'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:core-back'
  - 'mode:supervised'
milestone: m-10
dependencies: []
references:
  - T-103
  - 'https://github.com/avvale/aurora-catalyst/pull/241'
priority: high
type: spike
ordinal: 46000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un handler de negocio que llama directamente a un servicio escribe sin validar ni normalizar. Los decoradores `@ApplySchema` y `@Sanitize` viven en la frontera del handler CRUD, así que ese camino los salta. El valor llega crudo a la base de datos, y el tipo declarado en el YAML deja de ser un contrato.

Evidencia: medido en T-103 (PR #241). El cierre de un lote escribe `new Date().toISOString()` en `endDate` a través de `updatePositionByIdService` (`production-planning-close-production-order-position.handler.ts:60` y `:63`), sin pasar por el handler decorado. En el legacy esto era imposible: el value object vivía en el dominio y ningún camino lo esquivaba. El valor `2026-06-10 15:20:41+00` que paró la facturación tampoco pasó por `DateTypeHandler`, porque un valor validado tendría la hora a cero.

Hecho cuando: existe el inventario de esas escrituras, con su riesgo por campo, y una propuesta de dónde debe vivir la normalización para que ningún camino la salte.

Test command: pnpm --filter aurora-back test -- production-planning

Files to touch:
- backend/src/@app/production-planning/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe el inventario de handlers que escriben por servicio sin pasar por un handler decorado, con fichero y línea, y el campo que escribe cada uno
- [x] #2 Cada entrada declara qué validación o normalización se salta y qué valor incorrecto podría persistir, con una medición que lo demuestre
- [x] #3 La propuesta dice dónde debe vivir la normalización para que ningún camino la esquive, con sus alternativas y su coste; la decisión la toma una persona
- [x] #4 Queda registrado si el valor `15:20:41` de `device.deregisteredAt` proviene de uno de esos caminos o de una importación externa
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
Evidencia de las condiciones de aceptación. El entregable completo es `.backlog/docs/doc-7 - Inventario-de-escrituras-que-saltan-ApplySchema.md`, 351 líneas.

AC #1 — Sección 4.1 del documento: catorce hallazgos con fichero, línea, clase, método, campo y tipo declarado. Barrido de 667 handlers de `backend/src/`, 452 sin decorador, 17 candidatos leídos enteros. Sección 4.2: dos categorías sistémicas, el flujo de token OAuth (5 ficheros) y los workers BullMQ de `biller` (7 ficheros), con sus valores representativos.

AC #2 — Sección 5. Medición con el `sanitizeRecord` real y entradas del `FieldSchema` real de `business-partner-portal/supplier-document`. Cinco valores que el camino esquivado persiste hoy y que el camino decorado rechaza: fecha con hora sobre un campo `date`, objeto `Date`, decimal de escala 3 sobre `decimal[12,2]`, enum fuera de lista y `char(3)` de cuatro caracteres. Salida verbatim en el documento. Una medición previa del barrido usaba `enumOptions` inventadas; queda corregida y sustituida en la misma sección.

AC #3 — Secciones 7 y 8. Tres alternativas con su coste y lo que cada una deja abierto: plantilla del generador, saneado en el servicio, saneado en el repositorio. La sección 7 documenta la restricción que limita a las dos últimas: el cambio no es aditivo, porque el doble saneado encadena dos hashes bcrypt sobre un campo `password`. Decisión tomada por el responsable del tablero el 2026-09-17: plantilla ahora, saneado en el servicio como cambio con nombre propio.

AC #4 — Sección 6. Importación externa, con confianza alta. Los cuatro handlers de escritura de `biller/device` llevan `@ApplySchema`, y `date.type-handler.ts` rechaza toda cadena que no sea `YYYY-MM-DD`. Las 18 filas comparten segundo de `created_at` (2026-09-15 22:58:17), un día antes de que la columna pasara de `timestamptz` a `date`, y coinciden con el Excel entregado que documenta el design de `add-biller-master-data`. No probable desde aquí: el script del insert en lote no está en el repositorio.

Seguimiento creado: T-117 (plantilla), T-118 (saneado en el servicio), T-119 (desplazamiento horario de `DateTimeTypeHandler.sanitize()`, hallado de paso y fuera del alcance de esta tarea). Milestone nuevo m-12, Integridad de la escritura, para las dos primeras.

DoD #1 — `pnpm --filter aurora-back test -- production-planning`: 14 suites, 77 tests, todas pasan.

DoD #2 — No aplica, y está medido. El diff es un solo fichero bajo `.backlog/docs/`. PRETTIER_WORKSPACES (scripts/backlog/close.ts:1380) cubre packages/core-back/, packages/core-front/, backend/ y frontend/; ninguno casa. El lint de barrels solo mira ficheros .ts, y el diff no tiene ninguno.

## Registro de ejecución

- **Modo:** supervisada — la tarea es `mode:supervised` y su entregable vive bajo `.backlog/docs/`, prefijo de SLOT_EXECUTED_PATHS, que ningún carril puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** 2h 46m (In Progress 2026-09-17 18:26 UTC → PR 2026-09-17 21:12 UTC); nunca pasó por Queued
- **Fuente:** PR #247

Nota sobre la puerta de verificación. El tier es complex, pero el diff no lleva código escrito a mano: es un documento. Las puertas de calidad del CLAUDE.md raíz se aplican a código no trivial, así que no corrió `judgment-day` ni `/code-review`, y el registro lo dice en vez de aparentar una ronda. La verificación que sí corrió es otra: el orquestador reejecutó por su cuenta las dos afirmaciones que sostienen el informe, porque el script del barrido había construido las opciones del esquema a mano. Con el `FieldSchema` real y el `sanitizeRecord` real, el hallazgo de riesgo alto se confirma y una `enumOptions` inventada queda corregida en la sección 5 del documento.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-17 21:27
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
