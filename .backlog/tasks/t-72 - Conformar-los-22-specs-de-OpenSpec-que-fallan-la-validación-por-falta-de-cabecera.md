---
id: T-72
title: >-
  Conformar los 22 specs de OpenSpec que fallan la validación por falta de
  cabecera
status: In Progress
assignee: []
created_date: '2026-09-13 20:07'
updated_date: '2026-09-13 20:12'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:openspec'
dependencies: []
references:
  - openspec/specs/
priority: low
type: docs
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
**Problema:** `openspec validate --all` falla en 22 de los 159 specs de `openspec/specs/`. El validador exige las secciones `## Purpose` y `## Requirements`, y a esos 22 les falta al menos una. Mientras siga en rojo, la validación no sirve como puerta: nadie distingue un fallo nuevo del ruido de fondo.

**Evidencia:** medido el 2026-09-13 sobre `origin/main` `a8ccbcf4a` — `Totals: 146 passed, 22 failed (168 items)`. De los 22: 21 no tienen `## Purpose`, 15 no tienen `## Requirements`, 14 no tienen ninguna de las dos. **Ningún spec de los 146 que pasan carece de la cabecera**, así que es el discriminante exacto, no una correlación. Los 22: application-version, backend-mailer-templating, catalyst-data-layer-skill, color-picker-widget, component-catalog, dashboard-grid-responsive, hub-app-deprovisioning, hub-app-favorites, hub-app-registry, hub-dashboard, hub-oauth-provisioning, hub-per-app-access, northwind-shipment-log, northwind-stock-sync, oauth-token-retention, production-position-resource-assignment, report-category, spartan-ui-foundation, system-health-endpoint, widget-archetypes, widget-data-source, widget-permission-gating.

**Por qué incluye un test:** la gramática del `Test command:` (catalyst-backlog §1) solo admite `pnpm … <test|cli:test|test:*>`; `openspec validate --all` no cabe. Un `pnpm test:contracts` sin test nuevo pasaría sin comprobar nada. El guardián en `scripts/contracts/` es la única verificación honesta, y además impide que los 22 vuelvan. Es un test nuevo en una suite existente, no un artefacto arquitectónico.

**Ojo, no es mecánico:** `## Requirements` se inserta, pero los 21 `## Purpose` hay que **escribirlos**, uno por capacidad, y una frase falsa ahí es peor que la ausencia.

**Hecho cuando:** `openspec validate --all` pasa los 168 items y un test impide la regresión.

Test command: pnpm test:contracts

Files to touch:
- openspec/specs/
- scripts/contracts/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los 22 specs listados declaran ## Purpose y ## Requirements, y openspec validate --all pasa los 168 items
- [ ] #2 Cada ## Purpose nuevo describe la capacidad real de ese spec; ninguno es texto de relleno ni repite el titulo
- [ ] #3 Ningun requisito, escenario ni linea de contenido existente se pierde ni se reescribe al insertar las cabeceras
- [ ] #4 Un test en scripts/contracts/ falla si un spec de openspec/specs/ carece de alguna de las dos secciones, y se demuestra en rojo antes de arreglar los 22
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1) Test nuevo scripts/contracts/openspec-spec-headers.test.ts que verifica ## Purpose y ## Requirements en cada openspec/specs/*/spec.md; confirmado en rojo (21 sin Purpose, 15 sin Requirements, union=22, coincide con la evidencia de la tarea). 2) Corregir los 22 specs: insertar ## Requirements donde falte (mecanico, antes del primer ### Requirement:) y escribir ## Purpose real por capacidad (delegado a sub-agentes, revisado uno a uno). 3) Re-ejecutar pnpm test:contracts en verde. 4) prettier + barrels lint sobre el diff. 5) /code-review en contexto fresco (tier medium, path direct) con checklist de conformidad contra esta descripcion.
<!-- SECTION:PLAN:END -->
