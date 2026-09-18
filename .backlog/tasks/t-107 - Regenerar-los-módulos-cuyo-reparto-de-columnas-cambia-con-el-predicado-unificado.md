---
id: T-107
title: >-
  Regenerar los módulos cuyo reparto de columnas cambia con el predicado
  unificado
status: In Progress
assignee: []
created_date: '2026-09-16 10:38'
updated_date: '2026-09-18 08:25'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:frontend'
  - 'mode:supervised'
milestone: m-11
dependencies:
  - T-102
  - T-108
  - T-110
  - T-114
references:
  - T-102
priority: low
type: chore
ordinal: 93000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tras T-102 el generador emite un reparto de columnas distinto para los agregados que declaran una propiedad que no pinta nada. Los ficheros generados que hay en el repositorio siguen con el reparto viejo, así que el árbol está desfasado del generador y el cambio llega de forma dispersa, cuando alguien regenere un módulo por otro motivo.

Evidencia: medido sobre los 93 `*.aurora.yaml` de `cliter/` con el predicado real, cargando cada esquema con el `loadSchema` del generador: 32 agregados declaran al menos una propiedad `json`, `jsonb` o `relationship` many-to-many sin widget, y en 31 de ellos conviven con campos que sí se pintan. Esas propiedades consumían una celda del acumulado SPEC-14 sin emitir nada, así que `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts:116`) daba otro resultado. El único agregado no afectado es `cliter/message/outbox.aurora.yaml`.

Hecho cuando: los módulos afectados están regenerados, su maquetado revisado a ojo, y el árbol coincide con lo que emite el generador.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los 31 agregados medidos estan regenerados y su formulario compila
- [ ] #2 El maquetado resultante se ha revisado pantalla a pantalla y ninguna fila queda rota
- [ ] #3 Los ficheros .origin que deje la regeneracion estan conciliados, no borrados a ciegas
- [ ] #4 Una regeneracion posterior de cualquiera de esos modulos no produce diferencias
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
