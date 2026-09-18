---
id: T-118
title: Bajar el saneado del handler CRUD al servicio de escritura
status: To Do
assignee: []
created_date: '2026-09-17 21:09'
updated_date: '2026-09-18 05:58'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:core-back'
  - 'mode:supervised'
milestone: m-12
dependencies:
  - T-117
  - T-119
references:
  - T-111
  - .backlog/docs/doc-7
priority: medium
type: enhancement
ordinal: 107500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la validación y la normalización viven en `@ApplySchema`, un decorador de método sobre el `main()` del handler CRUD generado. Por debajo no hay nada: el servicio solo reenvía al repositorio, y el repositorio no valida. Cualquier llamante que inyecte un servicio de escritura y lo invoque directamente persiste un valor crudo. Poner el saneado en el servicio lo convierte en punto de paso obligado para el código de aplicación, sin invertir capas: el servicio sigue en la capa de aplicación, a diferencia del repositorio.

Evidencia: el inventario del spike T-111, `.backlog/docs/doc-7`. Catorce handlers verificados uno a uno que escriben por servicio sin decorador, más dos categorías sistémicas: los cinco servicios del flujo de token OAuth y los siete workers BullMQ de `biller`. Las secciones 1 y 7 del documento tienen el mecanismo medido y la comparación de las tres alternativas.

Restricción medida, no opcional: el cambio NO es aditivo. Si `@ApplySchema` sigue en el handler, el saneado corre dos veces, y para un campo `password` eso son dos hashes bcrypt encadenados. Marcar el payload como saneado tampoco vale: el handler de `update` construye `dataToUpdate` con `Obj.diffAtomic`, un objeto nuevo, y la marca se pierde ahí. Hay que QUITAR el saneado del handler, no solo añadirlo abajo. `@Format` se queda donde está: la dirección de lectura no se mueve.

Hecho cuando: ningún camino de aplicación escribe sin sanear, ningún campo se sanea dos veces, y la suite de core-back lo demuestra.

Orden: después de T-117. Si este cambio llega primero, la plantilla de T-117 emitiría un decorador que este cambio retira.

Sin línea de `Files to touch:` a propósito: el trabajo vive en `packages/core-back/`, que la guarda 1e bloquea en cola por política (SUPERVISED_ONLY_PATHS). La tarea se trabaja entera en sesión interactiva.

Test command: pnpm --filter @aurorajs.dev/core-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El saneado corre en el servicio de escritura, con el `operation` correcto derivado de la operación que el propio servicio representa, y `@Format` sigue en el handler sin cambios
- [ ] #2 `Sanitize` ya no se aplica en el handler CRUD: un campo `password` escrito por el camino decorado produce UN solo hash, con un test que falla si vuelve a aplicarse dos veces
- [ ] #3 Los catorce hallazgos de la sección 4.1 de doc-7 pasan por el saneado sin tocar su código, comprobado sobre al menos el hallazgo de riesgo alto y los dos de riesgo medio
- [ ] #4 Las dos categorías sistémicas de la sección 4.2 quedan resueltas o declaradas fuera de alcance con su razón: el flujo de token OAuth y los workers BullMQ de `biller`
- [ ] #5 Queda medido qué queda abierto: quién inyecte el repositorio directamente sigue esquivando el saneado, y el documento dice si eso ocurre hoy en algún sitio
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
Archivada el 2026-09-18 por YAGNI, decisión del responsable del tablero. Ningún incidente la respalda: el valor 15:20:41 de device.deregisteredAt vino de una importación externa (doc-7, sección 6), y los hallazgos de riesgo alto y medio nacen de la plantilla de additionalApis, que T-117 corrigió; los 32 handlers ya generados se regeneran en T-120. Lo que quedaba para esta tarea escribe valores calculados en servidor, sin ningún valor malo observable hoy. El coste era abrir core-back, quitar Sanitize de todos los handlers CRUD y regenerar todos los módulos, con riesgo de doble hash bcrypt. Si una escritura por servicio produce un valor malo real, se arregla ese campo en ese momento.
<!-- SECTION:NOTES:END -->
