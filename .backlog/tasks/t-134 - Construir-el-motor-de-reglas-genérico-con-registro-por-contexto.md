---
id: T-134
title: Construir el motor de reglas genérico con registro por contexto
status: In Progress
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-09-30 07:33'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:rules-engine'
milestone: m-17
dependencies:
  - T-133
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 12001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F8) pide un motor de reglas configurable y acumulativo. El propietario decidió el 2026-09-18 que sea una capacidad de producto: otro cliente debe añadir campos, operadores y acciones sin tocar el núcleo.
Evidencia: ningún contexto de cliter/ tiene motor de reglas; la F8+ de la Fase 2 ya exige añadir acciones en el propio IAG7.
Hecho cuando: un contexto inscribe sus campos comparables y sus acciones, el cliente configura reglas con orden de ejecución, y el motor evalúa un elemento y ejecuta todas las acciones cuyas condiciones se cumplen.

Artefactos nuevos permitidos: ninguno decidido. El lugar del motor se decide en /opsx:explore con el propietario, por la puerta de artefactos arquitectónicos. Los módulos CRUD de Reglas y Buzones del PRD pertenecen al motor, no al portal.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El núcleo no conoce ninguna acción ni campo concreto: cada contexto los inscribe en un registro
- [ ] #2 Operadores del PRD disponibles: existe, no existe, igual, distinto; añadir un operador no modifica el evaluador
- [ ] #3 La evaluación es acumulativa y respeta la prioridad numérica de cada regla
- [ ] #4 Reglas, condiciones, acciones con sus parámetros y destinos de correo viven en tablas editables con pantallas generadas
- [ ] #5 Re-evaluar un elemento re-ejecuta las acciones, y cada ejecución devuelve un resultado que el consumidor puede registrar
- [ ] #6 Una acción que falla no impide registrar las que ya se ejecutaron
- [ ] #7 La acción pasar a estado X usa el puerto de la máquina de estados
- [ ] #8 La tabla de códigos de destino asocia un código a uno o varios buzones, y una acción puede resolver sus destinos por el valor de un campo del elemento
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
