---
paths:
  - "packages/cli/**"
---

# Ámbito CLI — el generador

**`packages/cli/` se puede tocar en cualquier vía, interactiva o despachada** (ver `CLAUDE.md` de la
raíz): `HUMAN_REVIEW_PATHS` en `scripts/backlog/guards.ts` la marca como blanda — una tarea
despachada PUEDE cambiarla, y el cierre marca la PR resultante para revisión humana. Solo un cambio
al contrato de generación o a la FORMA de las plantillas es un artefacto arquitectónico, gobernado
por la Architectural Artifact Gate. Nunca marques una cabecera `@aurora-catalyst-generated` como
bloqueante.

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
