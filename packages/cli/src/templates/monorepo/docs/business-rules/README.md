# Catálogo de Business Rules

> Reglas de negocio (invariantes, validaciones, cascadas, políticas) del proyecto, legibles para
> humanos y para la IA. Fuente de verdad **complementaria** al código, no sustituta: memoria
> institucional y detector de incoherencias. El catálogo se cristaliza post-implementación.

## Dónde vive cada pieza

| Archivo / directorio                          | Qué es                                                                       |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| `blueprint/<bc>/business-rules/<aggregate>.md`   | Las reglas mismas. Una regla vive en un único archivo: el del agregado donde se observa su invariante final. |
| `blueprint/<bc>/business-rules/_tombstones.md`   | Lápidas de las reglas derogadas del bounded context (formato en `references/format.md` del skill). |
| `blueprint/business-rules-index.json`            | Índice consolidado, generado — no editar a mano.                             |
| [`_schema.json`](./_schema.json)              | JSON Schema del frontmatter, usado por `br:validate`.                        |
| [`INDEX.md`](./INDEX.md)                      | Navegación humana, generada — no editar a mano.                              |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md)        | Documentación técnica de cada componente (scripts, hooks, integración OpenSpec, CI). |
| [`MIGRATION.md`](./MIGRATION.md)              | Cómo portar el sistema a otro repositorio.                                   |

## Cómo operar el catálogo

| Comando                               | Función                                                       |
| --------------------------------------- | ---------------------------------------------------------------- |
| `pnpm br:generate`                    | Regenera `business-rules-index.json` y `INDEX.md`.            |
| `pnpm br:validate`                    | Valida formato y consistencia del catálogo.                   |
| `pnpm br:validate:citations`          | Cruza `@rule` en código con el catálogo (huérfanas/zombis).   |
| `pnpm br:check [args]`                | Validación dirigida (agregado, regla, branch, PR, working tree). |
| `/business-rules:promote [<archive>]` | Cristaliza reglas declaradas en un cambio de OpenSpec archivado. |
| `/business-rules:document <bc>/<agg>` | Bootstrap retroactivo de reglas desde código.                 |
| `/business-rules:audit [<bc>]`        | Reporte de salud, drift y tensiones semánticas.               |

## Dónde seguir leyendo

- **Cómo escribir una regla** (convención de IDs, frontmatter, mezcla de idiomas, estado y
  severidad, plantilla canónica) →
  [`.claude/skills/catalyst-business-rules-guard/references/format.md`](../../.claude/skills/catalyst-business-rules-guard/references/format.md).
- **Cómo crear, derogar o modificar una regla** →
  [`.claude/skills/catalyst-business-rules-guard/references/workflow.md`](../../.claude/skills/catalyst-business-rules-guard/references/workflow.md).
- **Cómo interpretar un audit** →
  [`.claude/skills/catalyst-business-rules-guard/references/audit.md`](../../.claude/skills/catalyst-business-rules-guard/references/audit.md).
- **Anti-patrones y las tres rutas de entrada** →
  [`.claude/skills/catalyst-business-rules-guard/SKILL.md`](../../.claude/skills/catalyst-business-rules-guard/SKILL.md).
- **Cómo funciona el sistema por dentro** (scripts, hooks, CI) → [`ARCHITECTURE.md`](./ARCHITECTURE.md).
- **Cómo portarlo a otro repo** → [`MIGRATION.md`](./MIGRATION.md).
- **Catálogo paralelo de reglas arquitectónicas** →
  [`docs/harness-rules/README.md`](../harness-rules/README.md).
