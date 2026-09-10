---
id: T-42
title: Document widget.group and seed its i18n group-title keys
status: In Progress
assignee: []
created_date: '2026-09-09 22:34'
updated_date: '2026-09-10 21:41'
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
ordinal: 9500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Two gaps around `widget.group`, found while working T-39, which is the FIRST use of `widget.group` anywhere in `cliter/`.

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
- [ ] #1 catalyst-schema documents widget.group, widget.span and widget.detailSort, including the exact-multiple-of-12 rule per group
- [ ] #2 generateFrontTranslations seeds a key for every distinct widget.group of the module
- [ ] #3 A group name colliding with a property name never overwrites the field label, and the behaviour is documented
- [ ] #4 A CLI test covers the seeding and the collision case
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
1) Leer code-writer.ts (generateFrontTranslations) y catalyst-schema SKILL.md. 2) Documentar widget.group/span/detailSort en catalyst-schema con la regla del múltiplo de 12. 3) Sembrar claves i18n de group en generateFrontTranslations (add-if-missing) sin pisar labels de propiedades en colisión. 4) Test TDD en packages/cli/test/ que cubra seeding y colisión. 5) Revisión /code-review con checklist de conformidad (path direct, tier medium).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Bloqueo de entorno, no resuelto: (1) Edit y Write sobre .claude/skills/catalyst-schema/SKILL.md son denegados por el motor de permisos ('don't ask mode'), pese a estar en 'Files to touch' de la tarea — probado por el sub-agente y por mí directamente, mismo resultado. Tengo la sección redactada y lista (widget.group/span/detailSort, regla de múltiplo de 12, colisión de claves i18n). (2) packages/cli no tiene node_modules en este worktree (paso de instalación propio, documentado en CLAUDE.md, aparte del install raíz); Bash para 'pnpm --dir packages/cli install' también es denegado, y el addendum del worker prohíbe ejecutar instalaciones. No puedo correr 'pnpm cli:test' con evidencia real. Hecho y verificable en el código: code-writer.ts (generateFrontTranslations) siembra clave i18n por cada widget.group distinto vía getFormDetailFieldsProperties, con guarda de colisión (salta + console.warn si el grupo coincide con una etiqueta de campo existente) — código en packages/cli/src/generator/engine/code-writer/code-writer.ts líneas ~1327-1352. Tests TDD añadidos en packages/cli/test/generator/engine/code-writer/code-writer-translations.test.ts (describe 'group title key seeding', 4 casos) pero SIN ejecutar — no hay evidencia de que pasen.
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
<!-- COMMENTS:END -->
