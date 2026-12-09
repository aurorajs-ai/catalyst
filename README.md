# Aurora Catalyst

Monorepo full-stack con generación de código **schema-first**: los esquemas en
`blueprint/*.module.yaml` son la fuente de verdad del modelo de dominio, y la CLI `catalyst` genera los
módulos de backend y frontend a partir de ellos. Sobre esa base se escribe el código a mano cuando
el dominio lo requiere.

> Este README es un **mapa**: te orienta y apunta a la documentación canónica de cada pieza. El
> detalle vive en su sitio (cohesión); aquí solo está el índice para no desincronizarse.

## Stack

| Capa     | Tecnologías                                                       |
| -------- | ----------------------------------------------------------------- |
| Backend  | NestJS 11, Sequelize, PostgreSQL, GraphQL + REST, Jest, Supertest |
| Frontend | Angular 22, Spartan UI, Tailwind 4, Apollo GraphQL                |
| Shared   | TypeScript, Prettier, Conventional Commits                        |
| Tooling  | pnpm workspaces, Husky, Commitlint                                |
| Infra    | SOPS (secretos)                                                   |

## Estructura del monorepo

| Directorio  | Qué contiene                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| `backend/`  | API NestJS (workspace `aurora-back`). Ver [`backend/CLAUDE.md`](./backend/CLAUDE.md).                    |
| `frontend/` | SPA Angular (workspace `aurora-front`). Ver [`frontend/CLAUDE.md`](./frontend/CLAUDE.md).                |
| `blueprint/`   | Esquemas `*.module.yaml` (fuente de verdad del dominio) y, por bounded context, `CONTEXT.md` + catálogos de reglas. |
| `docs/`     | Documentación de sistemas transversales (catálogos de reglas, schema base).                              |
| `openspec/` | Cambios SDD (Spec-Driven Development) gestionados con las skills `/openspec-*`.                      |
| `scripts/`  | Tooling de catálogos (`business-rules/`, `harness-rules/`, runtime compartido `_catalog-runtime/`).      |
| `.claude/`  | Skills, comandos y agentes para Claude Code.                                                             |

## Arranque rápido

```bash
pnpm install        # requiere pnpm 11.1.3 (campo packageManager)
pnpm dev            # backend + frontend en paralelo
```

Por workspace:

```bash
pnpm back:dev       # solo backend  (aurora-back)
pnpm front:dev      # solo frontend (aurora-front)
pnpm back:test      # tests backend (Jest)
pnpm front:test     # tests frontend
```

> El backend requiere **PostgreSQL** y secretos gestionados con **SOPS**. La configuración de entorno
> vive en `backend/` — consúltalo antes del primer arranque.

## Conceptos clave

- **Schema-first / generación de código.** El dominio se expresa en `blueprint/*.module.yaml` y la CLI
  `catalyst` genera los módulos. Skills: [`catalyst-schema`](./.claude/skills/catalyst-schema/SKILL.md)
  (editar esquemas) y [`catalyst-cli`](./.claude/skills/catalyst-cli/SKILL.md) (generar y reconciliar).
- **Paquetes de framework y el generador.** `packages/core-back/` y `packages/core-front/` cambian
  solo bajo dirección humana en sesión interactiva; `packages/cli/` (el generador) se puede tocar en
  cualquier vía, interactiva o despachada — ver "Framework packages and the generator" en
  [`CLAUDE.md`](./CLAUDE.md).
- **Catálogos de reglas.** Dos catálogos paralelos, complementarios al código:
  - [Business Rules](./docs/business-rules/README.md) — mapa de orientación; invariantes de
    **negocio** (validaciones, cascadas, políticas de dominio). Formato y procedimiento en
    [`catalyst-business-rules-guard`](./.claude/skills/catalyst-business-rules-guard/references/format.md).
  - [Harness Rules](./docs/harness-rules/README.md) — mapa de orientación; restricciones de
    **arquitectura/framework** (dónde viven las cosas, qué patrones se siguen). Formato y
    procedimiento en [`catalyst-harness-rules-guard`](./.claude/skills/catalyst-harness-rules-guard/references/format.md).
- **SDD (Spec-Driven Development).** Los cambios sustanciales se planifican con las skills `/openspec-*`
  (`explore → propose → apply-change → archive-change`); los artefactos viven en `openspec/`.

## Convenciones

- **Conventional Commits** obligatorios (validados por Commitlint vía Husky). Sin atribución de IA en
  los mensajes.
- **Prettier** formatea `backend/` y `frontend/` (`pnpm format`); `docs/` se mantiene con wrap manual.
- Hooks de **pre-commit** regeneran y validan los índices de los catálogos de reglas cuando cambian.

## Para agentes IA

Las instrucciones de orquestación, delegación y modos para Claude Code están en
[`CLAUDE.md`](./CLAUDE.md) (raíz) y en los `CLAUDE.md` de `backend/` y `frontend/`. Ese archivo es el
manual del agente; este README es la orientación para personas.
