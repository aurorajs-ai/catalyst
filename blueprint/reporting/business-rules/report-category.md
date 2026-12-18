---
bounded_contexts:
  - reporting
aggregates:
  - reporting/report-category
last_updated: 2026-07-02
keywords:
  - color hex
  - hex color
  - nombre único
  - unique name
  - validación color
  - color validation
  - categoría de reporte
  - report category
paths:
  - backend/src/@app/reporting/report-category/**
  - backend/src/@app/reporting/reporting.seed.ts
  - backend/src/@app/reporting/shared/services/reporting-system-report-loader.service.ts
  - blueprint/reporting/report-category.module.yaml
  - frontend/public/i18n/reporting/**
---

# Reglas de ReportCategory

> **Glosario**:
>
> - **ReportCategory**: entidad del bounded context `reporting` que representa una categoría de agrupación de reportes. Cada categoría lleva un `name` único (la etiqueta del panel izquierdo del catálogo) y un `color` en formato hexadecimal RGB (`#rrggbb`) que tinta los iconos y los puntos del catálogo.
> - **color-picker**: widget del form que garantiza que el campo se edita visualmente, pero no valida el formato en el servidor — la validación de formato es una regla de negocio, no del YAML ni del tipo varchar de core-back.
> - **idempotent seed**: `ReportingSeedReportCategoriesService` (invocado desde `ReportingSeeder` en cada boot) inserta las categorías INSERT-ONLY (`ignoreDuplicates: true`), apoyándose en el índice único de `name`, de modo que no genera duplicados aunque se ejecute varias veces.

---

## BR-REPORT-CATEGORY-001 — El color de una categoría debe ser un hex RGB válido (#rrggbb)

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | `openspec/changes/archive/2026-07-01-refine-reporting-catalog-and-categories/proposal.md`     |

### Enunciado

El campo `color` de una `ReportCategory` DEBE ser un código hexadecimal RGB de 7 caracteres con el formato exacto `#rrggbb` (almohadilla seguida de 6 dígitos hexadecimales, mayúsculas o minúsculas). Cualquier valor que no cumpla este formato invalida la operación de escritura (create, bulk-create, update-by-id, bulk-update, upsert) antes de que se persista ninguna fila. El YAML declara `type: varchar, maxLength: 8, widget.type: color-picker`; sin embargo, el handler de tipo varchar de core-back ignora `rules.pattern`, por lo que la validación del formato es responsabilidad de la capa de aplicación y se delega a la función compartida `reportingAssertValidColor()`, llamada en el body de cada handler de escritura.

### Casos exhaustivos

| # | `color` recibido  | Condición              | Resultado                                                           |
| - | ----------------- | ---------------------- | ------------------------------------------------------------------- |
| 1 | `#f97316`         | hex lowercase válido   | Aceptado; escritura continúa                                        |
| 2 | `#ABCDEF`         | hex uppercase válido   | Aceptado                                                            |
| 3 | `#aAbBcC`         | hex mixto válido       | Aceptado                                                            |
| 4 | `#000000`         | negro exacto           | Aceptado                                                            |
| 5 | `red`             | nombre de color CSS    | `BadRequestException` antes de cualquier escritura a la DB          |
| 6 | `#GGG`            | dígito hex inválido    | `BadRequestException` antes de cualquier escritura a la DB          |
| 7 | `#12345678`       | 9 caracteres — largo   | `BadRequestException` antes de cualquier escritura a la DB          |
| 8 | `#12345`          | 6 caracteres — corto   | `BadRequestException` antes de cualquier escritura a la DB          |
| 9 | `##123456`        | doble almohadilla      | `BadRequestException` antes de cualquier escritura a la DB          |
| 10 | `123456`         | sin almohadilla        | `BadRequestException` antes de cualquier escritura a la DB          |
| 11 | `rgb(0,0,0)`     | notación RGB CSS       | `BadRequestException` antes de cualquier escritura a la DB          |
| 12 | `''`             | cadena vacía           | `BadRequestException` antes de cualquier escritura a la DB          |

### Implementa

- `backend/src/@app/reporting/report-category/shared/functions/reporting-assert-valid-color.function.ts:13` — función `reportingAssertValidColor(color)`: valida con regex `^#[0-9A-Fa-f]{6}$`; lanza `BadRequestException` con `translation: 'reporting.error.invalidCategoryColor'` si falla.
- `backend/src/@app/reporting/report-category/application/create/reporting-create-report-category.handler.ts:32` — llamada a `reportingAssertValidColor(payload.color)` en create single; el createService no se invoca si la validación falla.
- `backend/src/@app/reporting/report-category/application/create/reporting-create-report-category.handler.ts:27-29` — bucle que llama `reportingAssertValidColor(item.color)` sobre cada ítem del bulk-create antes de persistir ninguno.
- `backend/src/@app/reporting/report-category/application/update/reporting-update-report-category-by-id.handler.ts:32-34` — guard `if (payload.color != null)` + llamada en update-by-id (solo si el campo se está actualizando).
- `backend/src/@app/reporting/report-category/application/update/reporting-update-report-categories.handler.ts:33-35` — guard + llamada en bulk-update.
- `frontend/public/i18n/reporting/en.json:58` — clave `reporting.error.invalidCategoryColor`: `"The category colour must be a valid hex code (e.g. #f97316)."`.
- `frontend/public/i18n/reporting/es.json:58` — clave `reporting.error.invalidCategoryColor`: `"El color de la categoría debe ser un hex válido (p. ej. #f97316)."`.

### Tests

- `backend/src/@app/reporting/report-category/shared/functions/reporting-assert-valid-color.function.spec.ts:'accepts valid hex color: #f97316'` (y test.each de validColors)
- `backend/src/@app/reporting/report-category/shared/functions/reporting-assert-valid-color.function.spec.ts:'rejects invalid color: red'` (y test.each de invalidColors)
- `backend/src/@app/reporting/report-category/application/create/reporting-create-report-category.handler.spec.ts:'accepts a valid hex color (#f97316) and delegates to createService'`
- `backend/src/@app/reporting/report-category/application/create/reporting-create-report-category.handler.spec.ts:'rejects invalid color "red" (named color) with BadRequestException before persistence'` (y test.each de invalidColors)

### Reglas relacionadas

- **BR-REPORT-CATEGORY-002** — complementaria: el `name` debe ser único; ambas reglas protegen la integridad del aggregate en escritura.

---

## BR-REPORT-CATEGORY-002 — El nombre de una categoría debe ser único

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | `openspec/changes/archive/2026-07-01-refine-reporting-catalog-and-categories/proposal.md`     |

### Enunciado

El campo `name` de una `ReportCategory` DEBE ser único en la tabla `reporting_report_category`: no puede existir más de una fila con el mismo nombre. La unicidad está garantizada por un índice único en la columna `name`, declarado vía `index: unique` en `blueprint/reporting/report-category.module.yaml` y materializado en el modelo Sequelize. La categoría es la unidad de clasificación y agrupación del catálogo de reportes; nombres duplicados romperían la agrupación visual y la asociación de color, que asume una correspondencia uno-a-uno entre nombre y fila de categoría. El seed de arranque (`ReportingSeedReportCategoriesService`) aprovecha esta unicidad para implementar idempotencia vía inserción INSERT-ONLY (`ignoreDuplicates: true`).

### Casos exhaustivos

| # | Situación                                                              | Resultado                                                                       |
| - | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1 | Crear una categoría con `name` no existente en la tabla                | Insertada correctamente; índice único no genera conflicto                       |
| 2 | Crear una segunda categoría con el mismo `name` que una existente      | Error de unicidad de la DB (`SequelizeUniqueConstraintError`); escritura rechazada |
| 3 | Actualizar una categoría con un `name` ya tomado por otra fila         | Error de unicidad de la DB; update rechazado                                    |
| 4 | Actualizar una categoría conservando su propio `name` (sin cambio)     | Permitido; el índice no genera conflicto consigo mismo                          |
| 5 | Seed de arranque con categoría ya existente (mismo `name`)             | Find devuelve la fila existente; create no se llama; idempotente                |
| 6 | Seed de arranque con categoría nueva (`name` no existente)             | Find devuelve null; categoría creada; no hay duplicado                          |

### Implementa

- `blueprint/reporting/report-category.module.yaml:37` — `index: unique` en el campo `name`; fuente de la declaración del índice único de la columna.
- `backend/src/@app/reporting/report-category/infrastructure/drizzle/reporting-drizzle-report-category.schema.ts:22-25` — `indexes: [{ fields: ['name'], unique: true }]` en el decorator `@Table`; materialización del índice único en Sequelize.
- `backend/src/@app/reporting/report-category/application/create/reporting-seed-report-categories.service.ts:21-25` — `seedAll()`: inserta las categorías vía `repository.insert(categories, { insertOptions: { conflictTarget: ['name'], conflictUpdateFields: [] } })`; la lista vacía hace que el motor Drizzle emita `ON CONFLICT ... DO NOTHING`, apoyándose en el índice único de `name` para implementar idempotencia en el seed de arranque sin sobrescribir las ediciones del operador.

### Tests

- `backend/src/@app/reporting/report-category/application/create/reporting-seed-report-categories.service.spec.ts:'forwards the categories and wraps the name-unique conflictTarget as insertOptions'` — verifica que el seed inserta con `conflictTarget: ['name']` y `conflictUpdateFields: []`.
- `backend/src/@app/reporting/report-category/application/create/reporting-seed-report-categories.service.spec.ts:'the service passes an empty conflictUpdateFields (DO NOTHING, never DO UPDATE)'` — verifica que el reseed nunca sobrescribe una fila existente (no duplica ni actualiza).

### Reglas relacionadas

- **BR-REPORT-CATEGORY-001** — complementaria: el `color` debe ser hex válido; ambas reglas protegen la integridad del aggregate en escritura.
