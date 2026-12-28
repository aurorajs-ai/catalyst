# Catálogo de Harness Rules

> Reglas de **arnés** (harness): convenciones arquitectónicas y de framework del proyecto — dónde
> viven las cosas, qué patrones se siguen. Catálogo paralelo al de
> [Business Rules (BR)](../business-rules/README.md): BR documenta invariantes de negocio, HR
> documenta cómo se estructura el código. Un developer debería descubrir ambos.

¿No sabes si lo que tienes es una decisión, una regla de negocio o una regla de harness? La comparación
está en el
[README de Business Rules](../business-rules/README.md#decisión-regla-de-negocio-o-regla-de-harness).

## Dónde vive cada pieza

| Archivo / directorio                        | Qué es                                                              |
| ---------------------------------------------- | ---------------------------------------------------------------------- |
| `blueprint/harness-rules/<topic>.md`           | Reglas core (`scope: project`).                                    |
| `blueprint/<bc>/harness-rules/<topic>.md`      | Reglas bc-bound / multi-bc — solo activas si `<bc>` está instalado. |
| `blueprint/harness-rules-index.json`           | Índice consolidado, generado — no editar a mano.                   |
| [`_schema.json`](./_schema.json)            | JSON Schema del frontmatter, usado por `hr:validate`.               |
| [`INDEX.md`](./INDEX.md)                    | Navegación humana, generada — no editar a mano.                    |

## Cómo operar el catálogo

| Comando                | Función                                                               |
| ------------------------ | -------------------------------------------------------------------- |
| `pnpm hr:generate`     | Regenera `harness-rules-index.json` y `INDEX.md`.                    |
| `pnpm hr:validate`     | Valida formato y consistencia del catálogo (exit `0` / `1` / `2`).    |
| `pnpm hr:check`        | Validación dirigida (topic, regla, branch, PR, working tree).        |
| `pnpm hr:lint-barrels` | Lint de barrels relacionado con las reglas de arquitectura.           |
| `/harness-rules:audit` | Único slash command de HR: salud/drift estructural + tensiones semánticas. Deliberadamente no hay `document` ni `promote` — ver [`.claude/skills/catalyst-harness-rules-guard/references/enforcement.md`](../../.claude/skills/catalyst-harness-rules-guard/references/enforcement.md). |

## Dónde seguir leyendo

- **Formato exacto de una regla** (frontmatter, `detect`, scope, mezcla de idiomas, estado y
  severidad, plantilla canónica, cómo crear/derogar/modificar) →
  [`.claude/skills/catalyst-harness-rules-guard/references/format.md`](../../.claude/skills/catalyst-harness-rules-guard/references/format.md).
- **Las tres capas de activación** (prompt-time, propose-time, write-time) y el split
  advisory vs content-blocked →
  [`.claude/skills/catalyst-harness-rules-guard/references/enforcement.md`](../../.claude/skills/catalyst-harness-rules-guard/references/enforcement.md).
- **Las tres rutas de entrada, COMPLY/VIOLATE/DEROGATE, anti-patrones** →
  [`.claude/skills/catalyst-harness-rules-guard/SKILL.md`](../../.claude/skills/catalyst-harness-rules-guard/SKILL.md).
- **Catálogo paralelo de reglas de negocio** →
  [`docs/business-rules/README.md`](../business-rules/README.md).
