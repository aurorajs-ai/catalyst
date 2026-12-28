# Catálogo de Business Rules

> Reglas de negocio (invariantes, validaciones, cascadas, políticas) del proyecto, legibles para
> humanos y para la IA. Fuente de verdad **complementaria** al código, no sustituta: memoria
> institucional y detector de incoherencias. El catálogo se cristaliza post-implementación.

## Decisión, regla de negocio o regla de harness

Son tres registros con responsabilidades distintas:

|                    | Decisión                                          | Regla de negocio (BR)                                   | Regla de harness (HR)                                 |
| ------------------ | ------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------- |
| **Responde a**     | Qué acordamos y por qué                           | Qué cumple siempre el sistema para el negocio           | Cómo se construye el código de este proyecto          |
| **Momento**        | Antes de construir                                | Después: el código ya la cumple                         | Mientras se escribe cualquier código                  |
| **Ejemplo**        | «Los importes se guardan en la divisa del documento, porque el proveedor reclama en ella» | «Una factura en otra divisa guarda el importe original y el cambio aplicado» | «El código entre bounded contexts vive en `@bridges/`» |
| **Cuándo se usa**  | Al crear o diseñar una tarea                      | Al tocar el código de ese agregado                      | Al escribir un fichero de las rutas que gobierna      |
| **Cómo cambia**    | Una persona la acepta o la sustituye por otra     | Se deroga y se crea otra                                | Se deroga y se crea otra, en un cambio propio         |
| **Dónde vive**     | `.backlog/decisions/`                             | `blueprint/<bc>/business-rules/`                        | `blueprint/harness-rules/` y `blueprint/<bc>/harness-rules/` |

**Para elegir**, responde en este orden:

1. ¿Solo afecta a una tarea? Es una pregunta con su respuesta en esa tarea, no una decisión.
2. ¿El código ya lo cumple y una persona del negocio lo reconocería? Es una regla de negocio.
3. ¿Limita cómo se escribe el código, sea cual sea la función? Es una regla de harness.
4. ¿Es un acuerdo, con su porqué, que guía trabajo futuro? Es una decisión.

**Un mismo acuerdo puede dar una decisión y, después, una regla.** La decisión guarda el porqué. Cuando
el código ya la cumple, la regla guarda el invariante y sus casos, y cita la decisión en `Origen` sin
copiarla.

**Si una decisión contradice una regla activa**, la regla sigue en vigor: aceptar la decisión no la
cambia.

- **Regla de negocio**: la tarea que aplica la decisión en el código deroga o sustituye la regla.
- **Regla de harness**: se deroga antes, en un cambio de arquitectura propio, no dentro de otra tarea.

Cómo se consulta, se propone y se acepta una decisión →
[`.claude/skills/catalyst-backlog/SKILL.md`](../../.claude/skills/catalyst-backlog/SKILL.md), sección 15.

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
