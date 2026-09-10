---
id: T-47
title: 'Documentar cómo se interpreta el informe de /harness-rules:audit'
status: In Progress
assignee: []
created_date: '2026-09-10 07:18'
updated_date: '2026-09-10 07:23'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-4
dependencies: []
references:
  - T-7
  - openspec/changes/archive/2026-09-10-split-rules-docs-by-reader/proposal.md
  - .claude/skills/business-rules-guard/references/audit.md
  - scripts/harness-rules/audit.ts
priority: medium
type: docs
ordinal: 52000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El comando `/harness-rules:audit` produce un informe que nadie sabe leer. Business sí tiene su guía de interpretación (`.claude/skills/business-rules-guard/references/audit.md`, 289 líneas, secciones A–E con qué hacer ante cada hallazgo); harness no tiene ninguna. La medición de T-7 clasificó esa ausencia como olvido, no como diferencia real entre los dos mecanismos: el patrón es el mismo — guion estructural determinista más continuación del LLM.

Qué hay que documentar, leído de `scripts/harness-rules/audit.ts`:

- Sección A (salud): conteos por estado, temas cubiertos, tamaño estimado del catálogo en tokens y su bucket.
- Sección B (deriva), seis comprobaciones mecánicas, y cada una pide una acción distinta:
  1a. globs de `paths` que no casan ningún fichero — gobierno muerto, **falla la auditoría con exit 2**.
  1b. globs de `### Anchor patterns` sin coincidencias — informativo, NO falla: un ancla vigila una violación que puede no existir todavía. Distinguir el ancla sana de la muerta o con errata es justo lo que hay que enseñar.
  2. `detect.pattern` activo que no casa ningún fichero gobernado (dientes muertos); un número muy alto de coincidencias se marca como "posiblemente demasiado amplio".
  3. regla `bc-bound` cuyo directorio `cliter/<bc>/` no existe (BC no instalado).
  4. incoherencia entre `scope` y `bounded_contexts`.
  5. citas `@rule HR-…` huérfanas y reglas zombis (activas, >30 días, sin citar). Hoy vacío: 0 citas HR.
  6. marcadores `[VERIFICAR]` / `[ASUNCIÓN]` viejos.
- Sección E (tensiones semánticas): no la produce el guion. La añade Claude al continuar el comando.

Diferencias con business que la guía debe respetar, no copiar: harness no tiene ciclo de `promote` ni de `document`, así que la guía no puede terminar mandando cristalizar nada; y la severidad de una regla no decide su nivel de enforcement — lo decide su detectabilidad (campo `detect`).

NO ES DESPACHABLE. El fichero vive bajo `.claude/`, que está en la lista dura `SLOT_EXECUTED_PATHS`: el guard 1c bloquea en cola cualquier tarea que lo declare, en las dos vías. Se trabaja en sesión interactiva, donde una persona lee el diff. No la encoles.

Test command: pnpm test:packager

Files to touch:
- .claude/skills/harness-rules-guard/references/audit.md
- .claude/skills/harness-rules-guard/SKILL.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe `.claude/skills/harness-rules-guard/references/audit.md` y explica cada sección que produce `scripts/harness-rules/audit.ts`, con la acción concreta que pide cada hallazgo
- [ ] #2 Está escrito por qué 1a falla la auditoría (exit 2) y 1b no, y cómo se distingue un ancla sana de una muerta o con errata
- [ ] #3 La guía no manda cristalizar ni promocionar nada: se dice explícitamente que harness no tiene ciclo de `promote` ni de `document`
- [ ] #4 Está escrito que el nivel de enforcement lo decide la detectabilidad (campo `detect`), no la severidad de la regla
- [ ] #5 `SKILL.md` de harness-rules-guard apunta a la guía nueva desde donde hoy nombra el comando de auditoría
- [ ] #6 La guía no duplica contenido que ya vive en `format.md` o `enforcement.md`: lo enlaza
- [ ] #7 `pnpm hr:validate` y `pnpm test:packager` pasan, y el espejo del packager está regenerado
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
