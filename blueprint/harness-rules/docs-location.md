---
scope: project
bounded_contexts: []
last_updated: 2026-09-10
keywords:
  - documentación de reglas
  - rules documentation
  - formato de regla
  - rule format
  - docs location
  - duplicación
paths:
  - docs/business-rules/README.md
  - docs/harness-rules/README.md
detect:
  pattern: '### Enunciado'
  message: 'HR-DOCS-001 (blocking): el README de orientación de un catálogo de reglas no reproduce la plantilla de regla. El formato de regla vive en `.claude/skills/<catálogo>-guard/references/format.md` — edítalo ahí y enlaza desde el README, no lo pegues aquí.'
---

# Ubicación de la documentación de reglas

> **Glosario**:
>
> - **README de orientación**: `docs/business-rules/README.md` y `docs/harness-rules/README.md`,
>   un mapa de ~40 líneas (qué es el sistema, tabla de archivos, tabla de comandos, pointers). No es
>   el hogar del formato de regla.
> - **`references/format.md`**: el archivo de la skill guard (`catalyst-business-rules-guard` o
>   `catalyst-harness-rules-guard`) donde vive el formato exacto de una regla — frontmatter, plantilla
>   canónica, mezcla de idiomas, estado y severidad.

---

## HR-DOCS-001 — Sin plantilla de regla en el README de orientación

| Campo     | Valor                                                                 |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                              |
| Severidad | `blocking`                                                            |
| Origen    | propuesta `split-rules-docs-by-reader` (design.md D1, D3)             |

### Enunciado

Los README de orientación de los catálogos (`docs/business-rules/README.md`,
`docs/harness-rules/README.md`) no contienen la plantilla de regla ni contenido de formato: ese
contenido vive en `references/format.md` de la skill guard correspondiente. El marcador
`### Enunciado` es la primera sección de la plantilla canónica en ambos catálogos, así que su
aparición en un README de orientación es evidencia mecánica de que la plantilla se ha vuelto a
pegar ahí, reproduciendo un contenido que ya tiene un hogar único.

### Casos exhaustivos

| #   | Situación                                                                    | ¿Permitido? | Acción correcta                                                                                   |
| --- | ------------------------------------------------------------------------------ | ----------- | ---------------------------------------------------------------------------------------------------- |
| 1   | Editar la tabla de archivos o la tabla de comandos del README                 | SÍ          | Editar directamente; es contenido propio del mapa de orientación.                                   |
| 2   | Añadir o corregir un pointer a otro documento                                 | SÍ          | Editar directamente.                                                                                 |
| 3   | Pegar la plantilla canónica de una regla (con su sección `### Enunciado`) en el README | **NO**      | Escribirla en `.claude/skills/<catálogo>-guard/references/format.md` y enlazar desde el README.     |
| 4   | Copiar de vuelta al README una sección completa de `format.md` "por claridad" | **NO**      | El README enlaza a `format.md`; no reproduce su contenido.                                          |

### Anchor patterns

- El heading literal `### Enunciado` en contenido escrito a `docs/business-rules/README.md` o
  `docs/harness-rules/README.md` — el mismo patrón que declara `detect.pattern`.

### Reglas relacionadas

- **HR-ACL-001** — mismo mecanismo de content-guard (detección de un patrón literal en escritura),
  aplicado aquí a duplicación de documentación en vez de a un double cast.
