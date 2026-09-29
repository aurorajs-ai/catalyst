---
paths:
  - "**/.claude/skills/*/SKILL.md"
  - ".claude/skills/REGISTRY.md"
---

# Estás editando una skill — el registry queda obsoleto

Al terminar, invoca **`.claude/skills/catalyst-update-skill-registry/SKILL.md`** para regenerar
`.claude/skills/REGISTRY.md`.

No es opcional ni cosmético: un registry obsoleto **miente al siguiente Claude** y rompe el
descubrimiento de skills. Aplica al crear, editar, borrar o renombrar cualquier `SKILL.md`.

`REGISTRY.md` es generado. No lo edites a mano: regenéralo.

Dos avisos:

- **Crear** una skill nueva, borrarla o renombrarla no es un `Read`, así que esta rule no dispara
  en esos casos. La obligación sigue vigente igual — está en el `CLAUDE.md` de la raíz.
- `frontend/.claude/skills/spartan/` es contenido vendorizado, instalado desde el repo oficial
  `spartan-ng/spartan` con `npx skills add` (el comando está en `frontend/CLAUDE.md`). **No lo
  edites a mano**: para actualizarlo, vuelve a ejecutar ese comando.

Un solo patrón `**/.claude/skills/*/SKILL.md` cubre todos los ámbitos, la raíz incluida: **`**/`
casa con cero segmentos** en el glob engine del harness. Medido en sesión limpia — con este patrón
como único candidato, leer `.claude/skills/catalyst-schema/SKILL.md` (que está en la raíz) disparó
esta regla. No hace falta un patrón extra que ancle la raíz.
