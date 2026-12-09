---
paths:
  - "blueprint/**/*.module.yaml"
---

# Estás tocando un schema Aurora — la fuente de verdad del modelo de dominio

Lee **`.claude/skills/catalyst-schema/SKILL.md`** antes de editar.

Reglas que se incumplen con más frecuencia:

- Todo módulo necesita `description` **antes** de `aggregateProperties`, y **cada campo** una
  descripción que explique el POR QUÉ, no el QUÉ.
- Campos obligatorios en todos los módulos: `id` → `rowId` → …campos… → `createdAt` → `updatedAt`
  → `deletedAt`.
- `type: id` **nunca** lleva `length`.
- Relaciones: el lado con FK usa `type: id` + bloque `relationship`; el inverso usa
  `type: relationship`. **Nunca los dos en el mismo módulo.**
- Índices: PostgreSQL corta en 63 caracteres. Calcula
  `snake_case(bc)_snake_case(módulo)_snake_case(campo)` y añade `indexName` si se pasa.
- IDs de agregados ajenos **no** van en un `array`/`jsonb`: eso es una relación oculta sin
  integridad. Usa `many-to-many` + `pivot` salvo que encaje en una de las cuatro categorías
  justificadas que documenta la skill.

Después de editar el YAML hay que regenerar: lee también
`.claude/skills/catalyst-cli/SKILL.md`.

Los `*.module.yaml` bajo `packages/cli/test/**/__fixtures__/` **no** entran aquí: son fixtures de
codegen, entradas congeladas de un test.
