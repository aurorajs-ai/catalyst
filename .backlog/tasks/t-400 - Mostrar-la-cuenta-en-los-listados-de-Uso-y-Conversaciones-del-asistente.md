---
id: T-400
title: Mostrar la cuenta en los listados de Uso y Conversaciones del asistente
status: Done
assignee: []
created_date: '2026-11-14T20:39:00Z'
updated_date: '2026-11-15T11:25:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
dependencies: []
priority: medium
type: enhancement
ordinal: 272001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los listados de Uso y Conversaciones del asistente no muestran de quién es cada fila. En Uso no se ve qué cuenta gastó los tokens.
Evidencia: assistant-usage.columns.ts y assistant-conversation.columns.ts no tienen columna accountId. El YAML declara accountId como type id sin relación con iam a propósito (sin acoplamiento tools → iam), y el generador no emite columna para él. Detectado al escribir el manual de tools (PR #713).
Hecho cuando: ambos listados muestran una columna que identifica la cuenta de forma legible, con un diseño cross-BC aprobado (port/ACL, no relación directa).

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/tools/assistant-*/**/*.spec.ts --watch=false

Files to touch:
- blueprint/tools/assistant-usage.module.yaml
- blueprint/tools/assistant-conversation.module.yaml
- frontend/src/app/domains/admin/apps/tools/assistant-usage/
- frontend/src/app/domains/admin/apps/tools/assistant-conversation/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El listado de Uso del asistente muestra la cuenta de cada fila — columna `accountUsername` en `assistant-usage.columns.ts`; comprobado en `pnpm dev`; fila 2026-11 con username en BD (PR #716)
- [x] #2 El listado de Conversaciones del asistente muestra la cuenta de cada fila — columna en `assistant-conversation.columns.ts`; comprobado en `pnpm dev`; turno 2026-11-15 con username en BD (PR #716)
- [x] #3 tools no importa código de iam: la etiqueta de la cuenta procede del token (snapshot en la escritura), sin lectura cross-BC — grep de la tarea 7.2 vacío, sin port ni `@bridges`; confirmado por conformidad y judgment-day
- [x] #4 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios
- [x] #5 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — actualizado assistant-usage, assistant-conversation (en, es)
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

- **Modo:** supervisada — tarea Complex con diseño cross-BC por decidir (mode:supervised)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #716
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-15T11:25:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
