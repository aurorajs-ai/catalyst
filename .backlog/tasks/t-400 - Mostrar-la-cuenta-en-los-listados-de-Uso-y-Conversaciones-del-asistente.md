---
id: T-400
title: Mostrar la cuenta en los listados de Uso y Conversaciones del asistente
status: In Progress
assignee: []
created_date: '2026-11-14T20:39:00Z'
updated_date: '2026-11-15T08:48:00Z'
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
- cliter/tools/assistant-usage.module.yaml
- cliter/tools/assistant-conversation.module.yaml
- frontend/src/app/domains/admin/apps/tools/assistant-usage/
- frontend/src/app/domains/admin/apps/tools/assistant-conversation/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El listado de Uso del asistente muestra la cuenta de cada fila
- [ ] #2 El listado de Conversaciones del asistente muestra la cuenta de cada fila
- [ ] #3 tools no importa código de iam: la etiqueta de la cuenta procede del token (snapshot en la escritura), sin lectura cross-BC
- [ ] #4 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #5 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
