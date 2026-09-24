---
paths:
  - "**/*.eta"
---

# Estás tocando una plantilla de codegen (`.eta`)

Lee **`packages/cli/.claude/skills/eta-templating/SKILL.md`** antes de editar.

Un `.eta` no es un fichero de texto normal: Aurora configura Eta con `autoTrim: false`, así que
**cada tag es responsable de su propio whitespace** y no hay red de seguridad. Un `<% %>` sin
`-%>` deja una línea en blanco en el código generado.

Gotcha que rompe el parser sin avisar: los apóstrofes dentro de comentarios `//` en un bloque JS
(`<%_ ... _%>`) abren un string fantasma. Usa `/* */` ahí.

`packages/cli/` se puede tocar en cualquier vía, interactiva o despachada; una tarea despachada que
la toque marca su PR para revisión humana (`HUMAN_REVIEW_PATHS` en `scripts/backlog/guards.ts`; ver
`CLAUDE.md` de la raíz).
