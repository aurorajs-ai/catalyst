---
paths:
  - "packages/cli/**"
---

# Ámbito CLI — el generador (Framework mode EXCLUSIVAMENTE)

**Solution mode no toca `packages/cli/`.** Si la tarea pertenece de verdad al generador, cambia de
modo con `/catalyst-dev-mode framework` antes de seguir. Nunca propongas cambios aquí desde
Solution mode, y nunca marques una cabecera `@aurora-catalyst-generated` como bloqueante.

Lee **`packages/cli/CLAUDE.md`**, y según la tarea:

- editar una plantilla `.eta` de codegen → `packages/cli/.claude/skills/eta-templating/SKILL.md`
- **consumir** el CLI (`catalyst generate`, reconciliación `.origin`, qué va en YAML y qué en
  código) → `.claude/skills/catalyst-cli/SKILL.md` (ámbito monorepo)

Dos hechos del entorno que rompen a quien no los sabe:

- `packages/cli` está **deliberadamente fuera** del workspace pnpm (D8). `pnpm --filter` sobre él
  imprime "No projects matched the filters" y **sale con código 0 sin hacer nada**. Usa
  `pnpm cli:test` / `pnpm cli:build` desde la raíz, o `pnpm --dir packages/cli <script>`.
- `packages/cli/src/templates/` contiene los **scaffolds** que `catalyst init` copia. Su `.claude/`
  y su `CLAUDE.md` son un espejo del real, generado por `scripts/packager/monorepo.mjs`. **No los
  edites a mano**: se regeneran.

Distinción que decide si un arreglo se autopropaga: un `.ts` plano en las plantillas es **scaffold**
(solo se aplica en `init`); un `.eta` es **codegen** (se regenera en cada `catalyst generate`).
