---
id: T-47
title: 'Documentar cómo se interpreta el informe de /harness-rules:audit'
status: Done
assignee: []
created_date: '2026-09-10 07:18'
updated_date: '2026-09-10 08:42'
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
modified_files:
  - .claude/skills/harness-rules-guard/references/audit.md
  - .claude/skills/harness-rules-guard/SKILL.md
  - CLAUDE.md
  - >-
    packages/cli/src/templates/monorepo/.claude/skills/harness-rules-guard/references/audit.md
  - >-
    packages/cli/src/templates/monorepo/.claude/skills/harness-rules-guard/SKILL.md
  - packages/cli/src/templates/monorepo/CLAUDE.md
priority: medium
type: docs
ordinal: 80500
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
  3. regla `bc-bound` cuyo directorio `blueprint/<bc>/` no existe (BC no instalado).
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
- [x] #1 Existe `.claude/skills/harness-rules-guard/references/audit.md` y explica cada sección que produce `scripts/harness-rules/audit.ts`, con la acción concreta que pide cada hallazgo
- [x] #2 Está escrito por qué 1a falla la auditoría (exit 2) y 1b no, y cómo se distingue un ancla sana de una muerta o con errata
- [x] #3 La guía no manda cristalizar ni promocionar nada: se dice explícitamente que harness no tiene ciclo de `promote` ni de `document`
- [x] #4 Está escrito que el nivel de enforcement lo decide la detectabilidad (campo `detect`), no la severidad de la regla
- [x] #5 `SKILL.md` de harness-rules-guard apunta a la guía nueva desde donde hoy nombra el comando de auditoría
- [x] #6 La guía no duplica contenido que ya vive en `format.md` o `enforcement.md`: lo enlaza
- [x] #7 `pnpm hr:validate` y `pnpm test:packager` pasan, y el espejo del packager está regenerado
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
PR https://github.com/avvale/aurora-catalyst/pull/131 — rama `docs/hr-audit-guide`, commit `683707f`.

## Qué se entregó

`.claude/skills/harness-rules-guard/references/audit.md` (379 líneas, español, como su gemela de business y como el propio informe). Explica cada sección que emite `scripts/harness-rules/audit.ts`, la lógica del código de salida, y la acción concreta de cada uno de los nueve hallazgos de deriva.

Hallazgos de la medición que la guía incorpora y que no estaban en el enunciado de la tarea:

- **El guion emite solo A y B.** No hay C ni D. Business sí las tiene (asunciones pendientes, pointers cross-BC); en harness las asunciones viejas son la comprobación 6 y el concepto cross-BC no existe.
- **`emptyAnchorGlobs` (1b) es el único array fuera de `hasWarnings()`.** Todo lo demás eleva la salida a `2`, incluido **un bucket de tamaño distinto de `OK`** — con 150 reglas activas el audit ya sale con `2` aunque la sección B esté limpia.
- **La etiqueta «dientes muertos» de la comprobación 2 engaña.** Un `detect.pattern` describe siempre una violación, así que cero coincidencias es el estado normal de una regla obedecida. El caso real: `HR-DOCS-001` sale marcado y la acción correcta es ninguna.
- **La lista de zombis no mide deriva hoy.** El código tiene cero citas `@rule HR-…`, así que las 9 zombis son «reglas activas con más de 30 días», por construcción. La guía prohíbe explícitamente añadir citas en masa para vaciar la lista.
- **No existe alias `pnpm hr:audit`.** Se invoca con el slash command o `npx tsx scripts/harness-rules/audit.ts`.

Deriva colateral corregida: `SKILL.md` apunta a la guía desde los tres sitios donde nombra el comando, y el pie de índice de skills de `CLAUDE.md` (segunda capa del protocolo de descubrimiento) ahora lista el fichero. Se regeneró con `.claude/scripts/generate-skills-index.ts`, no a mano.

## Verificación

| Comprobación | Resultado |
| --- | --- |
| `pnpm hr:validate` | 11 archivos, 0 errores, 0 warnings |
| `pnpm test:packager` | 219 tests, 0 fallos |
| `pnpm test:skills-index` | 21 tests, 0 fallos |
| Espejo del packager | Regenerado; sin deriva fuera de los ficheros del cambio |
| Receta `fast-glob` de la guía | Ejecutada en el worktree; devuelve resultados reales |

Puerta de verificación (tier Medium, vía directa): `/code-review` en contexto fresco con la lista de criterios de aceptación inyectada como checklist de conformidad. Veredicto: **sin bloqueantes**, los 7 criterios PRESENTES con evidencia. Se corrigieron los cuatro hallazgos menores: una línea de ejemplo parafraseada (comprobación 4), una ruta relativa que el guion imprime absoluta (comprobación 5), el modo de fallo de un índice viejo pero válido (no sale con `1`: sale con `0`/`2` y números equivocados), y una afirmación inexacta sobre la guía de business.

TDD no aplica: el cambio es prosa, sin lógica que testear.

## Notas sobre el Definition of Done

- **Prettier no aplica a este diff.** El script `format` solo cubre `aurora-back` y `aurora-front`; no hay `lint-staged` ni paso de prettier en el pre-commit. El diff es markdown bajo `.claude/` y el espejo.
- **`hr:lint-barrels` sale con `2` en la base.** Todos sus hallazgos son ficheros `.ts` generados del frontend. El diff no toca ningún `.ts`.
<!-- SECTION:FINAL_SUMMARY:END -->
