---
id: T-42
title: Document widget.group and seed its i18n group-title keys
status: Done
assignee: []
created_date: '2026-09-09 22:34'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-6
dependencies: []
references:
  - T-39
priority: medium
type: feature
ordinal: 44500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Two gaps around `widget.group`, found while working T-39, which is the FIRST use of `widget.group` anywhere in `blueprint/`.

1. `catalyst-schema/SKILL.md` documents neither `widget.group`, `widget.span` nor `widget.detailSort`, so the schema skill cannot teach the one mechanism that lays out a generated form. Author them, with the rule that made T-39 work: `applyAutoExpand` runs per container, so a group whose spans sum to an exact multiple of 12 keeps its declared widths, and one that does not gets its last field silently widened.

2. The generator does not seed the i18n keys for group titles. `generateFrontTranslations` (`packages/cli/src/generator/engine/code-writer.ts`) seeds property labels, enum options, `Title`, `{Module}Details` and `No{Plural}Found`, but nothing for `widget.group`. The template emits the title as `t('<bc>.<module>.<PascalCase(group)>')`, so the next module to declare a group renders an untranslated key with no warning. Seeding is add-if-missing, so it will not clobber hand-written values.

Watch the collision the T-39 design had to dodge: a group named `address` produces the key `Address`, which is already the `address` FIELD label. Whatever the seeder emits must not silently overwrite a field label — decide and document what happens when a group name collides with a property name.

Test command: pnpm cli:test

Files to touch:
- .claude/skills/catalyst-schema/
- packages/cli/src/generator/engine/code-writer.ts
- packages/cli/test/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 catalyst-schema documents widget.group, widget.span and widget.detailSort, including the exact-multiple-of-12 rule per group
- [x] #2 generateFrontTranslations seeds a key for every distinct widget.group of the module
- [x] #3 A group name colliding with a property name never overwrites the field label, and the behaviour is documented
- [x] #4 A CLI test covers the seeding and the collision case
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1) Leer code-writer.ts (generateFrontTranslations) y catalyst-schema SKILL.md. 2) Documentar widget.group/span/detailSort en catalyst-schema con la regla del múltiplo de 12. 3) Sembrar claves i18n de group en generateFrontTranslations (add-if-missing) sin pisar labels de propiedades en colisión. 4) Test TDD en packages/cli/test/ que cubra seeding y colisión. 5) Revisión /code-review con checklist de conformidad (path direct, tier medium).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Completada en sesión interactiva sobre la rama `task/T-42` (worktree `.claude/worktrees/task+T-42`). Los dos bloqueos del intento despachado eran del carril, no de la tarea: aquí `pnpm --dir packages/cli install` y la edición de `.claude/skills/**` funcionan sin problema.

EVIDENCIA POR CRITERIO
- AC1 — `.claude/skills/catalyst-schema/SKILL.md:225-322`, sección "Form Layout": tabla de las tres propiedades con rangos (contrastados con `aurora-2.0.json` → `widgetDefinition`), ejemplo YAML de `blueprint/biller/customer.aurora.yaml`, semántica del orden y regla de auto-expansión. Espejo `packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema/SKILL.md` idéntico byte a byte (`node scripts/packager/publish.mjs`, exit 0, sin deriva).
- AC2 — `code-writer.ts` (`generateFrontTranslations`): recolecta los grupos con `getFormDetailFieldsProperties` y siembra una clave por grupo distinto, add-if-missing, para cada fichero de idioma que emite el generador.
- AC3 — La siembra de grupos se ejecuta DESPUÉS de las etiquetas de campo, las opciones de enum y las claves de módulo, así que add-if-missing encuentra siempre al dueño legítimo de la clave: un grupo no puede quitarle el nombre a nadie. El `console.warn` queda como diagnóstico. Documentado en `SKILL.md:308-322`.
- AC4 — `packages/cli/test/generator/engine/code-writer/code-writer-translations.test.ts:482-628`, 5 tests. Suite completa `pnpm cli:test`: 2610 passing, 0 failing, exit 0.

CORRECCIÓN A LA REGLA QUE ENUNCIABA LA TAREA
El enunciado "un grupo cuyos spans suman un múltiplo exacto de 12 conserva sus anchos" es FALSO para grupos de más de una fila. Medido contra `applyAutoExpand` (`packages/cli/src/generator/domain/property-width.ts:116-136`): `[7,7,10]` → `[7,7,12]` y `[8,8,8]` → `[8,8,12]`, ambos con suma 24. La regla real es por FILA: cada fila que se forma debe cerrar en 12 exactos; si la última queda corta, se ensancha el ÚLTIMO campo del contenedor. Es la regla documentada.

DEFECTO ENCONTRADO Y CORREGIDO EN REVISIÓN
El código del intento anterior tenía la guarda de colisión limitada a las etiquetas de campo, y corría ANTES de sembrar las claves de módulo. Un grupo llamado `title` ganaba la carrera y dejaba el encabezado de la página de listado en "Title" en vez del plural del módulo, sin aviso. Reproducido con un test en rojo antes del arreglo (`does NOT clobber a module-level key when a group is named after one`).

PENDIENTES DECLINADOS (bajos, no bloqueantes)
- Un grupo cuyos campos son todos no renderizables (p. ej. `grid-elements-manager`) siembra una clave huérfana que ninguna `<h4>` consume. Ruido cosmético de i18n.
- `widget.tab` sigue sin documentar en catalyst-schema. La sección nueva acota su alcance explícitamente en vez de dar a entender que no existe.

PUERTAS
- Seguridad: no dispara. El diff no toca auth, secretos, endpoints, subidas, SQL crudo ni criptografía.
- Verificación (tier medium, path direct): `/code-review` en contexto fresco con checklist de conformidad. Veredicto dual; los hallazgos bloqueantes están corregidos en `e67bf6508` y `8674d7f33`.
- ESLint sobre el diff: 0 errores (los 64 avisos son previos y en otros ficheros).
- `hr:lint-barrels`: falla, con 0 hallazgos en `packages/cli` — deriva previa en `frontend/`.
- Prettier: `packages/cli` no está formateado con su propia config ni en `main`; los bloques nuevos sí lo están (prettier no propone ningún cambio sobre ellos).

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (needs-guidance)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-42/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 23:24
---
needs-guidance
He topado con dos bloqueos de entorno que no puedo resolver por mí mismo. Detengo el trabajo aquí y reporto para que una persona decida.

**Hecho (código escrito, no verificado con tests):**
- `code-writer.ts` (`generateFrontTranslations`) siembra una clave i18n por cada `widget.group` distinto, con guarda de colisión: si el grupo coincide con la etiqueta de un campo existente, salta la siembra y emite `console.warn`, sin sobrescribir nunca la etiqueta del campo.
- Tests TDD añadidos en `code-writer-translations.test.ts` (4 casos: siembra, idempotencia, colisión + warning, sin grupo).

**Bloqueado:**
1. `Edit` y `Write` sobre `.claude/skills/catalyst-schema/SKILL.md` están denegados por el motor de permisos, aunque ese archivo está en el `Files to touch` de la tarea. Probé ambas herramientas, mismo resultado. Tengo la sección redactada y lista para pegar.
2. `packages/cli` no tiene `node_modules` en este worktree (instalación propia, aparte de la raíz). `Bash` para instalarla está denegado, y además el addendum del worker prohíbe ejecutar instalaciones. No puedo correr `pnpm cli:test` con evidencia real.

status: needs-guidance

questions:
- question: ¿Puedes aplicar tú la sección redactada en `.claude/skills/catalyst-schema/SKILL.md` (documentando `widget.group`/`span`/`detailSort`), o ampliar el permiso de `Edit`/`Write` sobre ese archivo para este worktree?
  context: Tres intentos (Edit por el sub-agente, Edit y Write por mí) fueron denegados con "Claude Code is running in don't ask mode", pese a que el archivo está en `Files to touch` de T-42.
  hypothesis: Hay una restricción deliberada sobre `.claude/skills/**` en sesiones despachadas, para que ningún worker reescriba sus propios artefactos de gobernanza sin una persona de por medio.
- question: ¿Puedes ejecutar `pnpm --dir packages/cli install` en este worktree (o ampliar mi lista de Bash permitido para incluirlo), para poder correr `pnpm cli:test` con evidencia real antes de cerrar la tarea?
  context: `packages/cli/node_modules` no existe en este slot; es un paso de instalación aparte del `pnpm install` de la raíz, documentado en `packages/cli/CLAUDE.md`.
  hypothesis: El aprovisionamiento estándar del dispatcher solo corre el install de la raíz; las tareas que tocan `packages/cli` necesitan este paso extra, que hoy nadie ejecuta automáticamente.
Rama: task/T-42
Log: .backlog/.dispatch/T-42/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-10 22:06
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/143 (task/T-42 → main). Trabajada en sesión interactiva; los dos bloqueos del intento despachado eran del carril, no de la tarea.
---

created: 2026-09-10 22:16
---
PR #143 fusionada (merge commit `fcfc726e3`, 2026-09-10 22:14 UTC). Worktree `task+T-42` eliminado; rama `task/T-42` borrada en local y en remoto (GitHub ya la había borrado al fusionar). Cerrada a mano con la rama ya eliminada, así que ningún barrido posterior la revierte.
---
<!-- COMMENTS:END -->
