---
id: T-379
title: >-
  El catálogo de acciones guiadas es una pieza del BC que la CLI genera desde el
  YAML del módulo
status: Done
assignee: []
created_date: '2026-11-08T18:10:00Z'
updated_date: '2026-11-10T14:39:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
milestone: m-30
dependencies:
  - T-380
priority: medium
type: feature
ordinal: 251001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: actions.yaml vive dentro del manual (blueprint/<bc>/manual/actions.yaml), pero lo consumen la paleta de comandos, el asistente y ahora el relleno de formularios; no está definido como pieza de arquitectura, se escribe a mano y no puede declarar qué campos se rellenan. Además, ningún YAML de módulo declara si su formulario colabora con el asistente.

Evidencia (exploración de T-371, 2026-11-08): ACTION_FIELDS = id, route, kind, tourId, label (scripts/manual/compile.ts:518); solo existe blueprint/tools/manual/actions.yaml; el diseño archivado add-help-center-assistant/design.md:288 reservó la clave prefill para un change posterior.

Decisiones ya tomadas con el usuario:
- Tres piezas con un papel cada una: <módulo>.aurora.yaml (modelo de datos y pantallas generadas), processes.yaml (procesos de negocio: objetivo, pantallas en orden, reglas) y actions.yaml (operaciones que un usuario lanza en una pantalla). Un proceso se compone de acciones; el enlace en los datos (paso -> id de acción) NO se construye ahora.
- actions.yaml pasa a blueprint/<bc>/actions.yaml y se define en CLAUDE.md junto a processes.yaml.
- La CLI genera la base determinista desde el YAML, solo acciones create (open duplica la navegación; update necesita resolver un registro; delete nunca es una acción guiada). La IA o el desarrollador la pulen después; regenerar no pisa lo pulido (decisión de diseño pendiente del change).
- Procesos NO se generan: el YAML no tiene objetivo ni orden.
- Clave prefill: lista de campos por acción; la base generada pone los enum y booleanos del módulo.
- YAML: hasAssistant: true en el módulo (junto a hasTenant/hasAuditing/hasCustomFields) y hasAssistant: false en una propiedad para excluirla. password y encrypted quedan siempre excluidos.
Cada artefacto arquitectónico pasa por los cinco pasos del gate en la propuesta.
Change OpenSpec: promote-guided-action-catalog (bloque 2 de 3; ver notas de T-371).

Test command: pnpm cli:test

Files to touch:
- openspec/changes/promote-guided-action-catalog/
- CLAUDE.md
- blueprint/tools/actions.yaml
- blueprint/tools/manual/actions.yaml
- scripts/manual/
- packages/cli/src/
- packages/cli/src/templates/
- .claude/skills/catalyst-user-manual/
- .claude/skills/catalyst-schema/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 actions.yaml vive en blueprint/<bc>/actions.yaml y CLAUDE.md define aurora.yaml, processes.yaml y actions.yaml con un papel cada uno
- [x] #2 La CLI genera la base de acciones create desde el YAML del módulo y regenerar no pisa lo que se pulió a mano
- [x] #3 El catálogo no lleva la clave prefill: la compilación del manual la calcula desde el YAML del módulo (hasAssistant: true en el módulo; campos enum y boolean sin hasAssistant: false ni readOnly) y la escribe en la acción compilada
- [x] #4 El esquema del YAML acepta hasAssistant en el módulo y en la propiedad; password y encrypted nunca son rellenables
- [x] #5 Procesos y reglas de negocio revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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

- **Modo:** supervisada — tarea Complex de framework (mode:supervised), SDD interactivo
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #675
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-10T09:37:00Z

---

Exploración (2026-11-10): la lista prefill no se guarda en actions.yaml; se calcula en la compilación del manual (scripts/manual/compile.ts) desde el YAML del módulo. Una sola declaración y un enum nuevo llega sin tocar el catálogo. Regenerar: la CLI solo añade create-<módulo> si falta (no toca entradas existentes). Etiqueta generada = texto provisional por idioma del manual.

---

created: 2026-11-10T12:23:00Z

---

Evidencia de los criterios (PR #675):
#1 14 catálogos renombrados a blueprint/<bc>/actions.yaml (git diff -M: 100 %); CLAUDE.md define module.yaml, processes.yaml y actions.yaml.
#2 CodeWriter.appendCreateGuidedAction (packages/cli/src/generator/engine/code-writer/code-writer.ts:323); clave id o ruta; tests code-writer-guided-actions.test.ts (entrada pulida intacta, id renombrado sin duplicar).
#3 computePrefill en scripts/manual/compile.ts:533; la clave prefill en el catálogo falla la compilación (compile.test.ts:988); manual:compile: las 49 acciones llevan prefill.
#4 schema-loader.ts:136 (módulo) y :296 (propiedad); password/encrypted nunca rellenables (compile.test.ts:949).
#5 Procesos: sin cambios (/processes:check). Reglas: sin cambios (/business-rules:check; solo la ruta del glosario de assistant-usage.md).
DoD: cli 5129, manual 115, packager 510, backend manual 90 en verde; Prettier y lint de barrels sin errores en el diff; PR #675 a main.

---

created: 2026-11-10T14:39:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
